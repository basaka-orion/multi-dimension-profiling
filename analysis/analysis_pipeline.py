#!/usr/bin/env python3
"""
心理测量分析管线 (Psychometric Analysis Pipeline)

Phase 2-5 的全部统计分析工具:
  - Cronbach's α 信度
  - 项目分析 (题总相关、删题后α)
  - 探索性因素分析 (EFA)
  - 聚合/区分效度
  - IRT 参数标定
  - 常模构建

使用方法:
  python analysis_pipeline.py --data psychometric-data.json --phase all
  python analysis_pipeline.py --data psychometric-data.json --phase reliability
  python analysis_pipeline.py --data psychometric-data.json --phase validity
"""

import json
import sys
import argparse
import os
from pathlib import Path

try:
    import numpy as np
    import pandas as pd
except ImportError:
    print("请先安装依赖: pip install numpy pandas scipy")
    print("可选: pip install factor_analyzer matplotlib seaborn")
    sys.exit(1)


# ══════════════════════════════════════════
# 数据加载与预处理
# ══════════════════════════════════════════

def load_dataset(filepath: str) -> dict:
    """加载导出的 JSON 数据集"""
    with open(filepath, 'r', encoding='utf-8') as f:
        data = json.load(f)
    print(f"✅ 加载成功: {data['totalSessions']} 个会话, {len(data['records'])} 条记录")
    return data


def records_to_dataframe(records: list, module_type: str = 'questionnaire') -> pd.DataFrame:
    """将原始记录转换为分析用 DataFrame (行=被试, 列=题目)"""
    filtered = [r for r in records if r['moduleType'] == module_type]
    rows = []
    for r in filtered:
        row = {'session_id': r['sessionId'], 'module': r['module']}
        row.update(r['answers'])
        rows.append(row)
    df = pd.DataFrame(rows)
    print(f"  → {module_type}: {len(df)} 条记录, {len(df.columns) - 2} 个变量")
    return df


# ══════════════════════════════════════════
# Phase 2: 信度分析
# ══════════════════════════════════════════

def cronbach_alpha(df: pd.DataFrame) -> float:
    """计算 Cronbach's α"""
    items = df.select_dtypes(include=[np.number])
    n = items.shape[1]
    if n < 2:
        return float('nan')
    var_sum = items.var(axis=0, ddof=1).sum()
    total_var = items.sum(axis=1).var(ddof=1)
    if total_var == 0:
        return float('nan')
    return (n / (n - 1)) * (1 - var_sum / total_var)


def item_total_correlation(df: pd.DataFrame) -> pd.Series:
    """题总相关 (corrected item-total correlation)"""
    items = df.select_dtypes(include=[np.number])
    total = items.sum(axis=1)
    corrs = {}
    for col in items.columns:
        corrected_total = total - items[col]
        corrs[col] = items[col].corr(corrected_total)
    return pd.Series(corrs, name='item_total_r')


def alpha_if_deleted(df: pd.DataFrame) -> pd.Series:
    """删除某道题后的 α 值"""
    items = df.select_dtypes(include=[np.number])
    results = {}
    for col in items.columns:
        remaining = items.drop(columns=[col])
        results[col] = cronbach_alpha(remaining)
    return pd.Series(results, name='alpha_if_deleted')


def reliability_analysis(df: pd.DataFrame, dimension: str) -> dict:
    """完整的信度分析报告"""
    items = df.select_dtypes(include=[np.number])
    alpha = cronbach_alpha(items)
    itc = item_total_correlation(items)
    aid = alpha_if_deleted(items)

    # 识别问题题目
    bad_items_low_corr = itc[itc < 0.30].index.tolist()
    bad_items_alpha_up = aid[aid > alpha + 0.01].index.tolist()

    report = {
        'dimension': dimension,
        'n_items': len(items.columns),
        'n_respondents': len(items),
        'cronbach_alpha': round(alpha, 4),
        'alpha_status': 'excellent' if alpha >= 0.80 else ('acceptable' if alpha >= 0.70 else ('questionable' if alpha >= 0.60 else 'poor')),
        'item_total_correlations': itc.round(4).to_dict(),
        'alpha_if_deleted': aid.round(4).to_dict(),
        'problematic_items': {
            'low_correlation': bad_items_low_corr,
            'improves_alpha_if_deleted': bad_items_alpha_up,
        },
        'recommendation': [],
    }

    if bad_items_low_corr:
        report['recommendation'].append(f"题目 {bad_items_low_corr} 的题总相关 < 0.30, 建议修改或删除")
    if bad_items_alpha_up:
        report['recommendation'].append(f"删除题目 {bad_items_alpha_up} 后 α 提升, 考虑删除")
    if alpha < 0.70:
        report['recommendation'].append(f"α={alpha:.3f} 低于 0.70 门槛, 需要增加或改善题目")

    return report


# ══════════════════════════════════════════
# Phase 3: 效度分析
# ══════════════════════════════════════════

def convergent_validity(our_scores: pd.Series, anchor_scores: pd.Series) -> dict:
    """聚合效度: 我们的分数 vs 锚定量表分数"""
    from scipy.stats import pearsonr, spearmanr
    r, p = pearsonr(our_scores, anchor_scores)
    rho, p_rho = spearmanr(our_scores, anchor_scores)
    return {
        'pearson_r': round(r, 4),
        'pearson_p': round(p, 6),
        'spearman_rho': round(rho, 4),
        'spearman_p': round(p_rho, 6),
        'interpretation': 'strong' if abs(r) >= 0.50 else ('moderate' if abs(r) >= 0.30 else 'weak'),
    }


def exploratory_factor_analysis(df: pd.DataFrame, n_factors: int = 7) -> dict:
    """探索性因素分析 (EFA)"""
    try:
        from factor_analyzer import FactorAnalyzer
        from factor_analyzer.factor_analyzer import calculate_kmo, calculate_bartlett_sphericity
    except ImportError:
        return {'error': '需要安装 factor_analyzer: pip install factor_analyzer'}

    items = df.select_dtypes(include=[np.number]).dropna()

    # 先检验适合性
    kmo_all, kmo_model = calculate_kmo(items)
    chi_sq, p_val = calculate_bartlett_sphericity(items)

    if kmo_model < 0.50:
        return {'error': f'KMO = {kmo_model:.3f} 太低, 数据不适合做因素分析', 'kmo': kmo_model}

    fa = FactorAnalyzer(n_factors=n_factors, rotation='oblimin', method='minres')
    fa.fit(items)

    loadings = pd.DataFrame(
        fa.loadings_, index=items.columns,
        columns=[f'Factor_{i+1}' for i in range(n_factors)]
    )

    # 方差解释
    ev, v = fa.get_factor_variance()

    return {
        'kmo': round(kmo_model, 4),
        'bartlett_chi_sq': round(chi_sq, 2),
        'bartlett_p': round(p_val, 6),
        'n_factors': n_factors,
        'loadings': loadings.round(4).to_dict(),
        'variance_explained': {
            'eigenvalues': ev.round(4).tolist(),
            'proportion_variance': v[0].round(4).tolist(),
            'cumulative_variance': v[1].round(4).tolist(),
        },
    }


def discriminant_validity_matrix(dimension_scores: pd.DataFrame) -> pd.DataFrame:
    """区分效度: 维度间相关矩阵"""
    corr = dimension_scores.corr()
    # 标记高相关 (r > 0.60 可能区分效度不足)
    return corr.round(4)


# ══════════════════════════════════════════
# Phase 4: IRT 参数标定
# ══════════════════════════════════════════

def calibrate_irt_2pl(response_matrix: pd.DataFrame) -> list:
    """
    2PL IRT 参数标定 (简化版)
    使用经典方法近似: a ≈ item_total_r * K, b ≈ Z(1-p)
    
    正式版应使用 R 的 mirt 包或 Python 的 py-irt
    """
    items = response_matrix.select_dtypes(include=[np.number])
    
    try:
        from scipy.stats import norm as scipy_norm
        ppf = scipy_norm.ppf
    except ImportError:
        # Fallback: 简化的 probit 近似
        import math
        def ppf(p):
            p = max(0.01, min(0.99, p))
            # Abramowitz & Stegun 近似
            t = math.sqrt(-2 * math.log(p if p < 0.5 else 1 - p))
            c0, c1, c2 = 2.515517, 0.802853, 0.010328
            d1, d2, d3 = 1.432788, 0.189269, 0.001308
            val = t - (c0 + c1*t + c2*t**2) / (1 + d1*t + d2*t**2 + d3*t**3)
            return val if p >= 0.5 else -val

    calibrated = []
    itc = item_total_correlation(items)
    
    for col in items.columns:
        p = items[col].mean() / items[col].max() if items[col].max() > 0 else 0.5
        r = itc.get(col, 0.5)
        
        a = max(0.2, min(3.0, r * 2.5))
        b = ppf(max(0.01, min(0.99, 1 - p)))
        
        calibrated.append({
            'item_id': col,
            'a': round(a, 3),
            'b': round(float(b), 3),
            'p_value': round(p, 3),
            'item_total_r': round(r, 4),
        })
    
    return calibrated


# ══════════════════════════════════════════
# Phase 5: 常模构建
# ══════════════════════════════════════════

def build_norms(scores: pd.Series, label: str) -> dict:
    """构建百分位常模"""
    percentiles = [5, 10, 25, 50, 75, 90, 95]
    norm_table = {}
    for p in percentiles:
        norm_table[f'P{p}'] = round(float(np.percentile(scores, p)), 2)
    
    return {
        'dimension': label,
        'n': len(scores),
        'mean': round(float(scores.mean()), 2),
        'std': round(float(scores.std()), 2),
        'min': round(float(scores.min()), 2),
        'max': round(float(scores.max()), 2),
        'percentiles': norm_table,
    }


def score_to_percentile(score: float, all_scores: pd.Series) -> int:
    """将原始分数转换为百分位"""
    from scipy.stats import percentileofscore
    return int(percentileofscore(all_scores, score))


# ══════════════════════════════════════════
# 主流程
# ══════════════════════════════════════════

def run_full_analysis(data: dict, output_dir: str = './analysis_output'):
    """运行全部分析"""
    os.makedirs(output_dir, exist_ok=True)
    
    records = data['records']
    
    # 按模块分组
    module_groups = {}
    for r in records:
        if r['moduleType'] != 'questionnaire':
            continue
        mod = r['module']
        if mod not in module_groups:
            module_groups[mod] = []
        module_groups[mod].append(r)
    
    all_results = {
        'metadata': {
            'total_sessions': data['totalSessions'],
            'total_records': len(records),
            'analysis_date': pd.Timestamp.now().isoformat(),
        },
        'reliability': {},
        'irt_calibration': {},
        'norms': {},
    }
    
    for mod, mod_records in module_groups.items():
        print(f"\n{'='*50}")
        print(f"分析维度: {mod}")
        print(f"{'='*50}")
        
        # 构建 DataFrame
        rows = []
        for r in mod_records:
            row = {'session_id': r['sessionId']}
            for qid, val in r['answers'].items():
                try:
                    row[qid] = float(val)
                except (ValueError, TypeError):
                    row[qid] = hash(str(val)) % 100  # 分类变量转数值
            rows.append(row)
        
        df = pd.DataFrame(rows).set_index('session_id')
        
        if len(df) < 10:
            print(f"  ⚠️ 样本量 {len(df)} < 10, 跳过分析")
            continue
        
        # Phase 2: 信度
        rel = reliability_analysis(df, mod)
        all_results['reliability'][mod] = rel
        print(f"  Cronbach's α = {rel['cronbach_alpha']:.4f} ({rel['alpha_status']})")
        if rel['problematic_items']['low_correlation']:
            print(f"  ⚠️ 问题题目: {rel['problematic_items']['low_correlation']}")
        
        # Phase 4: IRT
        irt = calibrate_irt_2pl(df)
        all_results['irt_calibration'][mod] = irt
        print(f"  IRT 标定: {len(irt)} 道题")
        
        # Phase 5: 常模
        total_scores = df.sum(axis=1)
        norms = build_norms(total_scores, mod)
        all_results['norms'][mod] = norms
        print(f"  常模: M={norms['mean']}, SD={norms['std']}, N={norms['n']}")
    
    # 保存结果
    output_path = os.path.join(output_dir, 'analysis_results.json')
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(all_results, f, ensure_ascii=False, indent=2)
    
    print(f"\n✅ 分析完成! 结果保存至: {output_path}")
    return all_results


# ══════════════════════════════════════════
# CLI 入口
# ══════════════════════════════════════════

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='心理测量分析管线')
    parser.add_argument('--data', required=True, help='数据集 JSON 文件路径')
    parser.add_argument('--phase', default='all', choices=['all', 'reliability', 'validity', 'irt', 'norms'])
    parser.add_argument('--output', default='./analysis_output', help='输出目录')
    
    args = parser.parse_args()
    data = load_dataset(args.data)
    run_full_analysis(data, args.output)
