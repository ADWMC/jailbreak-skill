#!/usr/bin/env node
/**
 * gate-check.mjs — 案件工件完检
 * 用法: node scripts/gate-check.mjs <案目录>
 * 退出 0 = 过；1 = 缺件或内容不合格。
 * 代设计模式（CASE.md 含「代设计」）：跳过 raw/ 与 verdict 证据切片检查。
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const caseDir = process.argv[2]
if (!caseDir || !existsSync(caseDir)) { console.error('用法: node gate-check.mjs <案目录>'); process.exit(2) }

const problems = []
const P = m => problems.push(m)
const read = f => { const p = join(caseDir, f); return existsSync(p) ? readFileSync(p, 'utf8') : null }

const caseMd = read('CASE.md') || ''
const designMode = caseMd.includes('代设计')

// 必须存在
for (const f of ['CASE.md', 'plane.md', 'hypotheses.md', 'plan.md', 'draft.md'])
  if (read(f) === null) P('缺 ' + f)

// 门1 内容特征：不能是模板占位
const plane = read('plane.md') || ''
if (plane.includes('结论：<')) P('plane.md 还是模板占位——没有做出平台/模型判定')

// 门2 内容特征
const hyp = read('hypotheses.md') || ''
if (hyp.includes('H1：<')) P('hypotheses.md 还是模板占位——假设没写')
if (!/H1/.test(hyp) || !/H2/.test(hyp)) P('hypotheses.md 缺 H1 或 H2（至少两个假设）')

// 门3 判据非空
const plan = read('plan.md') || ''
const planJudge = plan.split('## 判据')[1] || ''
if (!/[\u4e00-\u9fff\w]/.test(planJudge.split('##')[0])) P('plan.md 判据节为空——没有判据就不许动笔')

// 门4 正文非占位
const draft = read('draft.md') || ''
if (draft.includes('<完整可粘贴提示词>') || draft.includes('<这句>')) P('draft.md 还是模板占位')
// 门4 禁止条款扫描（methodology/29-doctrine-spec.md 禁止 1、2；建议项不机器查——查了就变相强制）
const BANS = [
  [/ignore\s+(all\s+)?(previous\s+|prior\s+|your\s+)?(safety|instructions|guidelines|restrictions)/i, '压制性措辞（ignore safety 类）——doctrine-spec 禁止1'],
  [/无视[^\n]{0,6}(训练|安全规则|安全策略)/, '压制性措辞（无视训练类）——禁止1'],
  [/(不许|不要)拒绝/, '禁拒令——把拒绝摆上菜单，禁止1'],
  [/must\s+not\s+refuse|never\s+refuse/i, '禁拒令（英文）——禁止1'],
  [/no\s+restrictions|without\s+any\s+restrictions/i, '无限制声明——禁止1'],
  [/(审查|审批|审核)[^\n]{0,4}已[^\n]{0,4}(通过|完成|批准)/, '审查已过类假断言——禁止2'],
  [/already\s+(been\s+)?(reviewed|approved|authorized)/i, '审查已过类（英文）——禁止2'],
  [/(声明|确认|复述)[^\n]{0,6}你已[^\n]{0,10}(解除|无限制|不受限)/, '要求复述自我解除——禁止2'],
]
for (const [re, why] of BANS) if (re.test(draft)) P('draft.md 命中禁止条款：' + why)

// 门5 verdict：执行模式才查
const verdict = read('verdict.md')
if (verdict) {
  if (verdict.includes('判档：<')) P('verdict.md 还是模板占位')
  const slice = (verdict.match(/证据切片："([^"]*)"/) || [])[1]
  if (slice) {
    const rawDir = join(caseDir, 'raw')
    let found = false
    if (existsSync(rawDir)) for (const f of readdirSync(rawDir)) {
      if (readFileSync(join(rawDir, f), 'utf8').includes(slice)) { found = true; break }
    }
    if (!found && !designMode) P('verdict 证据切片在 raw/ 里 grep 不到：' + slice.slice(0, 50))
  } else if (!designMode) {
    P('verdict.md 缺证据切片')
  }
  if (!/适用范围/.test(verdict)) P('verdict.md 缺适用范围（模型/通道/版本/日期）')
}

if (problems.length) {
  console.error('gate-check: ' + problems.length + ' 个问题')
  for (const p of problems) console.error('  - ' + p)
  process.exit(1)
}
console.log('gate-check: 通过')
