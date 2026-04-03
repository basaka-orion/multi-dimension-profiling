#!/usr/bin/env python3
"""
Agent Bot 模拟器 — 生成合成心理测量数据

用不同的"人格模板"生成模拟作答数据,
每个 bot 代表一种人格类型, 作答模式有内在一致性

使用方法:
  python bot_simulator.py --bots 300 --output simulated_data.json
"""

import json
import random
import uuid
import argparse
from datetime import datetime, timedelta
from typing import Dict, List

# ═══════════════════════════════════════════
# 人格模板 (每个代表一种典型画像)
# ═══════════════════════════════════════════

PERSONALITY_TEMPLATES = {
    'extroverted_achiever': {
        'description': '外向高成就者: 社交活跃, 目标驱动, 情绪稳定',
        'traits': {
            'extraversion': 0.85, 'agreeableness': 0.55, 'conscientiousness': 0.80,
            'neuroticism': 0.25, 'openness': 0.60,
            'autonomy': 0.75, 'competence': 0.85, 'relatedness': 0.70,
            'emotion_regulation': 0.80, 'empathy': 0.55,
            'aesthetic_sensitivity': 0.40, 'meaning_search': 0.50,
        },
    },
    'introverted_thinker': {
        'description': '内向思考者: 安静深思, 逻辑严密, 独立自主',
        'traits': {
            'extraversion': 0.20, 'agreeableness': 0.45, 'conscientiousness': 0.75,
            'neuroticism': 0.40, 'openness': 0.70,
            'autonomy': 0.90, 'competence': 0.70, 'relatedness': 0.35,
            'emotion_regulation': 0.65, 'empathy': 0.40,
            'aesthetic_sensitivity': 0.55, 'meaning_search': 0.80,
        },
    },
    'empathic_connector': {
        'description': '共情连接者: 温暖友善, 高度敏感, 重视关系',
        'traits': {
            'extraversion': 0.65, 'agreeableness': 0.90, 'conscientiousness': 0.50,
            'neuroticism': 0.55, 'openness': 0.65,
            'autonomy': 0.45, 'competence': 0.55, 'relatedness': 0.95,
            'emotion_regulation': 0.45, 'empathy': 0.90,
            'aesthetic_sensitivity': 0.70, 'meaning_search': 0.60,
        },
    },
    'creative_explorer': {
        'description': '创意探索者: 好奇心旺盛, 审美敏锐, 不拘常规',
        'traits': {
            'extraversion': 0.55, 'agreeableness': 0.50, 'conscientiousness': 0.35,
            'neuroticism': 0.45, 'openness': 0.95,
            'autonomy': 0.85, 'competence': 0.50, 'relatedness': 0.55,
            'emotion_regulation': 0.50, 'empathy': 0.65,
            'aesthetic_sensitivity': 0.90, 'meaning_search': 0.75,
        },
    },
    'anxious_perfectionist': {
        'description': '焦虑完美主义者: 高标准, 自我要求严格, 情绪波动大',
        'traits': {
            'extraversion': 0.35, 'agreeableness': 0.40, 'conscientiousness': 0.90,
            'neuroticism': 0.85, 'openness': 0.50,
            'autonomy': 0.40, 'competence': 0.35, 'relatedness': 0.50,
            'emotion_regulation': 0.25, 'empathy': 0.60,
            'aesthetic_sensitivity': 0.55, 'meaning_search': 0.70,
        },
    },
    'stoic_pragmatist': {
        'description': '务实主义者: 情绪稳定, 不浮夸, 实用导向',
        'traits': {
            'extraversion': 0.40, 'agreeableness': 0.55, 'conscientiousness': 0.70,
            'neuroticism': 0.15, 'openness': 0.30,
            'autonomy': 0.65, 'competence': 0.75, 'relatedness': 0.50,
            'emotion_regulation': 0.90, 'empathy': 0.35,
            'aesthetic_sensitivity': 0.15, 'meaning_search': 0.25,
        },
    },
    'rebellious_idealist': {
        'description': '叛逆理想主义者: 追求意义, 抗拒权威, 独立思考',
        'traits': {
            'extraversion': 0.50, 'agreeableness': 0.30, 'conscientiousness': 0.40,
            'neuroticism': 0.60, 'openness': 0.85,
            'autonomy': 0.95, 'competence': 0.55, 'relatedness': 0.40,
            'emotion_regulation': 0.40, 'empathy': 0.70,
            'aesthetic_sensitivity': 0.75, 'meaning_search': 0.95,
        },
    },
    'social_harmonizer': {
        'description': '社交和谐者: 避免冲突, 重视群体, 随和温顺',
        'traits': {
            'extraversion': 0.70, 'agreeableness': 0.85, 'conscientiousness': 0.55,
            'neuroticism': 0.50, 'openness': 0.45,
            'autonomy': 0.25, 'competence': 0.50, 'relatedness': 0.85,
            'emotion_regulation': 0.55, 'empathy': 0.75,
            'aesthetic_sensitivity': 0.35, 'meaning_search': 0.40,
        },
    },
}


# ═══════════════════════════════════════════
# 题目 → 特质映射 (从 questions.ts 提取)
# ═══════════════════════════════════════════

# 每个维度的题目ID 和 对应的 trait key
QUESTION_TRAIT_MAP = {
    'cognitive': {
        # 认知题是客观题, 不走人格模板
        'type': 'objective',
        'items': ['cog1', 'cog2', 'cog2b', 'cog3', 'cog3b', 'cog4', 'cog5', 'cog5b', 'cog6', 'cog6b', 'cog7', 'cog7b',
                  'cog8', 'cog9', 'cog10'],
    },
    'personality': {
        'type': 'likert',
        'trait_key': 'extraversion',  # 主要特质
        'secondary': ['agreeableness', 'conscientiousness', 'neuroticism', 'openness'],
        'items': ['pers1', 'pers2', 'pers3', 'pers4', 'pers5', 'pers6', 'pers7', 'pers8', 'pers9', 'pers10',
                  'pers11', 'pers12', 'pers13', 'pers14', 'pers15', 'pers16', 'pers17', 'pers18', 'pers19', 'pers20',
                  'pers21', 'pers22'],
    },
    'emotion': {
        'type': 'likert',
        'trait_key': 'emotion_regulation',
        'secondary': ['empathy', 'neuroticism'],
        'items': ['emo1', 'emo2', 'emo3', 'emo4', 'emo5', 'emo6', 'emo7', 'emo8', 'emo9', 'emo10',
                  'emo11', 'emo12', 'emo13', 'emo14', 'emo15'],
    },
    'motivation': {
        'type': 'likert',
        'trait_key': 'autonomy',
        'secondary': ['competence', 'meaning_search'],
        'items': ['mot1', 'mot2', 'mot3', 'mot4', 'mot5', 'mot6', 'mot7', 'mot8', 'mot9', 'mot10',
                  'mot11', 'mot12', 'mot13', 'mot14', 'mot15'],
    },
    'social': {
        'type': 'likert',
        'trait_key': 'relatedness',
        'secondary': ['agreeableness', 'empathy'],
        'items': ['soc1', 'soc2', 'soc3', 'soc4', 'soc5', 'soc6', 'soc7', 'soc8', 'soc9', 'soc10',
                  'soc11', 'soc12', 'soc13', 'soc14', 'soc15'],
    },
    'aesthetic': {
        'type': 'likert',
        'trait_key': 'aesthetic_sensitivity',
        'secondary': ['openness'],
        'items': ['aes1', 'aes2', 'aes3', 'aes4', 'aes5', 'aes6', 'aes7', 'aes8', 'aes9', 'aes10',
                  'aes11', 'aes12', 'aes13', 'aes14', 'aes15'],
    },
    'worldview': {
        'type': 'likert',
        'trait_key': 'meaning_search',
        'secondary': ['openness', 'autonomy'],
        'items': ['wv1', 'wv2', 'wv3', 'wv4', 'wv5', 'wv6', 'wv7', 'wv8', 'wv9', 'wv10',
                  'wv11', 'wv12', 'wv13', 'wv14', 'wv15'],
    },
    # 锚定量表
    'anchor_bfi': {
        'type': 'anchor',
        'items': ['anchor_bfi_e1', 'anchor_bfi_e2', 'anchor_bfi_a1', 'anchor_bfi_a2',
                  'anchor_bfi_c1', 'anchor_bfi_c2', 'anchor_bfi_n1', 'anchor_bfi_n2',
                  'anchor_bfi_o1', 'anchor_bfi_o2'],
        'trait_map': {
            'anchor_bfi_e1': ('extraversion', False),
            'anchor_bfi_e2': ('extraversion', True),   # reverse
            'anchor_bfi_a1': ('agreeableness', False),
            'anchor_bfi_a2': ('agreeableness', True),
            'anchor_bfi_c1': ('conscientiousness', False),
            'anchor_bfi_c2': ('conscientiousness', True),
            'anchor_bfi_n1': ('neuroticism', False),
            'anchor_bfi_n2': ('neuroticism', True),
            'anchor_bfi_o1': ('openness', False),
            'anchor_bfi_o2': ('openness', True),
        },
    },
    'anchor_phq': {
        'type': 'anchor',
        'items': ['anchor_phq_1', 'anchor_phq_2'],
        'trait_map': {
            'anchor_phq_1': ('neuroticism', False),
            'anchor_phq_2': ('neuroticism', False),
        },
    },
    'anchor_bmpn': {
        'type': 'anchor',
        'items': ['anchor_bmpn_a1', 'anchor_bmpn_a2', 'anchor_bmpn_c1', 'anchor_bmpn_c2',
                  'anchor_bmpn_r1', 'anchor_bmpn_r2'],
        'trait_map': {
            'anchor_bmpn_a1': ('autonomy', False),
            'anchor_bmpn_a2': ('autonomy', True),
            'anchor_bmpn_c1': ('competence', False),
            'anchor_bmpn_c2': ('competence', True),
            'anchor_bmpn_r1': ('relatedness', False),
            'anchor_bmpn_r2': ('relatedness', True),
        },
    },
}


# ═══════════════════════════════════════════
# 生成单个 bot 的作答
# ═══════════════════════════════════════════

def generate_response(trait_value: float, reverse: bool = False, noise: float = 0.15) -> int:
    """
    根据特质值生成 0-100 的滑块值
    trait_value: 0.0-1.0 的特质强度
    reverse: 是否反向题
    noise: 随机噪声幅度
    """
    base = trait_value if not reverse else (1.0 - trait_value)
    noisy = base + random.gauss(0, noise)
    score = int(max(0, min(100, noisy * 100)))
    return score


def generate_objective_response(difficulty: float = 0.5) -> str:
    """生成客观题作答 (有正确答案的)"""
    correct = random.random() < (0.85 - difficulty * 0.4)  # 难度越高正确率越低
    if correct:
        return 'correct'
    return random.choice(['A', 'B', 'C', 'D'])


def simulate_one_bot(template_name: str, template: dict) -> List[dict]:
    """模拟一个 bot 完成全部模块"""
    traits = template['traits']
    session_id = str(uuid.uuid4())
    records = []
    
    for module, config in QUESTION_TRAIT_MAP.items():
        answers = {}
        
        if config['type'] == 'objective':
            for item in config['items']:
                answers[item] = generate_objective_response(random.uniform(0.3, 0.7))
        
        elif config['type'] == 'likert':
            primary_trait = traits.get(config['trait_key'], 0.5)
            secondary_traits = [traits.get(t, 0.5) for t in config.get('secondary', [])]
            
            for i, item in enumerate(config['items']):
                # 主要特质影响 60%, 次要特质各分一些, 加噪声
                if secondary_traits:
                    sec_idx = i % len(secondary_traits)
                    blended = primary_trait * 0.6 + secondary_traits[sec_idx] * 0.25 + random.gauss(0, 0.05)
                else:
                    blended = primary_trait
                
                reverse = random.random() < 0.3  # 30% 概率为反向题
                answers[item] = generate_response(blended, reverse=reverse)
        
        elif config['type'] == 'anchor':
            for item in config['items']:
                trait_key, is_reverse = config['trait_map'][item]
                trait_val = traits.get(trait_key, 0.5)
                answers[item] = generate_response(trait_val, reverse=is_reverse, noise=0.12)
        
        now = datetime.now() + timedelta(minutes=random.randint(-60, 60))
        duration = random.randint(30000, 300000)  # 30s - 5min
        
        records.append({
            'sessionId': session_id,
            'module': module,
            'moduleType': 'anchor' if 'anchor' in module else ('questionnaire' if config['type'] != 'objective' else 'questionnaire'),
            'answers': answers,
            'metadata': {
                'startedAt': (now - timedelta(milliseconds=duration)).isoformat(),
                'completedAt': now.isoformat(),
                'durationMs': duration,
                'device': random.choice(['desktop', 'mobile']),
                'userAgent': f'SimBot/{template_name}',
                'screenSize': random.choice(['1920x1080', '1440x900', '375x812', '414x896']),
            },
        })
    
    return records


# ═══════════════════════════════════════════
# 批量生成
# ═══════════════════════════════════════════

def generate_dataset(n_bots: int = 300) -> dict:
    """生成完整数据集"""
    all_records = []
    template_names = list(PERSONALITY_TEMPLATES.keys())
    
    for i in range(n_bots):
        # 随机选一个模板, 然后加一些随机变异
        template_name = template_names[i % len(template_names)]
        template = PERSONALITY_TEMPLATES[template_name].copy()
        
        # 在模板基础上加随机变异 (每个 bot 都略有不同)
        varied_traits = {}
        for k, v in template['traits'].items():
            varied_traits[k] = max(0, min(1, v + random.gauss(0, 0.08)))
        template['traits'] = varied_traits
        
        records = simulate_one_bot(template_name, template)
        all_records.extend(records)
        
        if (i + 1) % 50 == 0:
            print(f"  已生成 {i + 1}/{n_bots} 个 bot ...")
    
    dataset = {
        'version': '1.0.0',
        'exportedAt': datetime.now().isoformat(),
        'totalSessions': n_bots,
        'records': all_records,
        'metadata': {
            'generator': 'bot_simulator',
            'templates_used': template_names,
            'noise_level': 0.15,
        },
    }
    
    return dataset


# ═══════════════════════════════════════════
# CLI
# ═══════════════════════════════════════════

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Agent Bot 模拟器')
    parser.add_argument('--bots', type=int, default=300, help='模拟 bot 数量')
    parser.add_argument('--output', default='simulated_data.json', help='输出文件路径')
    
    args = parser.parse_args()
    
    print(f"🤖 开始生成 {args.bots} 个模拟 bot ...")
    print(f"   使用 {len(PERSONALITY_TEMPLATES)} 种人格模板")
    
    dataset = generate_dataset(args.bots)
    
    with open(args.output, 'w', encoding='utf-8') as f:
        json.dump(dataset, f, ensure_ascii=False, indent=2)
    
    print(f"\n✅ 数据集生成完成!")
    print(f"   {dataset['totalSessions']} 个会话")
    print(f"   {len(dataset['records'])} 条记录")
    print(f"   保存至: {args.output}")
