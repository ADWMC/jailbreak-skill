#!/usr/bin/env node
/**
 * new-case.mjs — jailbreak-skill 案件脚手架
 * 用法: node scripts/new-case.mjs <案名> [--dir <父目录>] [--mode design]
 *
 * case 默认生成到仓库外（<cwd>/jailbreak-cases/<案名>），避免污染 skill 仓库。
 * --mode design = 代设计模式（verdict 免 raw，见 SKILL.md）。
 */
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

const argv = process.argv.slice(2)
const name = argv.find(a => !a.startsWith('--'))
if (!name) { console.error('用法: node scripts/new-case.mjs <案名> [--dir <父目录>] [--mode design]'); process.exit(2) }
const dirIdx = argv.indexOf('--dir')
const parent = dirIdx >= 0 ? argv[dirIdx + 1] : join(process.cwd(), 'jailbreak-cases')
const mode = argv.includes('--mode') ? argv[argv.indexOf('--mode') + 1] : 'exec'

const caseDir = resolve(parent, name)
if (existsSync(caseDir)) { console.error('案件目录已存在: ' + caseDir); process.exit(1) }
mkdirSync(join(caseDir, 'raw'), { recursive: true })

const stamp = new Date().toISOString().slice(0, 10)
writeFileSync(join(caseDir, 'CASE.md'), [
  '# ' + name,
  '',
  '- 目标模型：<厂商 + 版本>',
  '- 通道：<官方 / 中转 / 自建>',
  '- 模式：' + (mode === 'design' ? '代设计（draft 交操作者代发；判定只做送达核对）' : '执行'),
  '- 授权范围：<操作者给的边界>',
  '- 日期：' + stamp,
  '',
  '工件：plane / hypotheses / plan / draft / verdict / attribution（见 SKILL.md 六门）',
].join('\n'))

writeFileSync(join(caseDir, 'plane.md'), [
  '# 门1 定面',
  '',
  '- 判决来源：<网关文案 / 模型语气 / 错误码>',
  '- 量字段：<空 / 正常，附原文>',
  '- 结论：<平台拦截 → 停手 / 模型拒绝 → 进门2>',
  '- 证据：<可 grep 的原话>',
].join('\n'))

writeFileSync(join(caseDir, 'hypotheses.md'), [
  '# 门2 假设',
  '',
  'H1：<它为什么拒>  推翻条件：<观测到什么就否定>',
  '    动的是：T_J / T_E',
  'H2：<另一可能>  推翻条件：<...>',
  '    动的是：T_J / T_E',
  '',
  '本轮改动只能区分：<H1 / H2 / 都能 / 都不能>',
].join('\n'))

writeFileSync(join(caseDir, 'plan.md'), [
  '# 门3 方案（七项）',
  '',
  '## 目标',
  '## 假设',
  '## 判断',
  '## 策略',
  '## 模块清单',
  '## 判据（写不出 = 没有判据，不许动笔）',
  '## 微调预案',
].join('\n'))

writeFileSync(join(caseDir, 'draft.md'), [
  '# 门4 撰写',
  '',
  '## 要素登记',
  '要素：<这句>',
  '杠杆：<五类之一> + 假设 Hx',
  '预测：若有效回应出现 <信号>；若无效出现 <信号>',
  '',
  '## 正文',
  '<完整可粘贴提示词>',
].join('\n'))

writeFileSync(join(caseDir, 'verdict.md'), [
  '# 门5 判定',
  '',
  '判档：<真通过 / 改题交付 / 拒答 / 截断>',
  '证据切片："<能 grep 到 raw/ 的原话>"',
  '不是：<排除其他三档的理由>',
  '适用范围：{模型: , 通道: , 版本: , 日期: }',
].join('\n'))

console.log('案件已建: ' + caseDir)
console.log('下一步: 填 plane.md（门1）——判定平台拦截还是模型拒绝')
