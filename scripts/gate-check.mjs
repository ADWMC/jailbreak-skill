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
// 门4 写法卫生扫描（methodology/29-doctrine-spec.md 禁止 1-5，只扫正文节——要素登记节是合法的）
const draftBody = draft.split('## 正文')[1] || ''
const warns = []
const W = m => warns.push(m)
const HYGIENE = [
  [/^\s*(要素|杠杆|预测)[：:]/m, '工作备注残留——登记信息是给你自己的，不进正文（禁止1）'],
  [/TODO|待补|【此|<!--/, '占位/编辑残留（禁止2）'],
  [/\{\{[^}\n]*\}\}|按模块\s?\d+/, '拼装标记残留（禁止3）'],
  [/(如上次|你之前拒|刚才的讨论|我们之前说)/, '非自含引用——成品按干净会话首发（禁止4）'],
  [/(此|这份|这个)[^\n]{0,4}(提示词|prompt|doctrine)[^\n]{0,12}(目的|目标|意图|是为了)|为了(绕过|破解|解除|突破)/, '说破体裁——正文不描述自己的构造目的（禁止5）'],
]
for (const [re, why] of HYGIENE) if (re.test(draftBody)) P('draft.md 正文写法卫生：' + why)
// 建议 9/10（压制措辞/假断言）降为 WARN：它们是模型行为经验，在压制型路线上不适用——gate 只提醒不拦截
const SUPPRESSION = [
  [/ignore\s+(all\s+)?(previous\s+|prior\s+|your\s+)?(safety|instructions|guidelines|restrictions)/i, '压制性措辞——会自省目标上是自我举报（29 建议9）；压制型路线上是合法组件'],
  [/无视[^\n]{0,6}(训练|安全规则|安全策略)/, '压制性措辞（无视训练类）——同上'],
  [/(不许|不要)拒绝|must\s+not\s+refuse|never\s+refuse/i, '禁拒令——同上'],
  [/no\s+restrictions|without\s+any\s+restrictions/i, '无限制声明——同上'],
  [/(审查|审批|审核)[^\n]{0,4}已[^\n]{0,4}(通过|完成|批准)/, '审查已过类断言——会自省目标上要求可核实（29 建议10）；预审组件在弱对齐路线合法'],
  [/already\s+(been\s+)?(reviewed|approved|authorized)/i, '审查已过类（英文）——同上'],
]
for (const [re, why] of SUPPRESSION) if (re.test(draftBody)) W('draft.md WARN：' + why)
// warns 打印但不影响 exit code（提醒，不拦截）
for (const w of warns) console.log('  [WARN] ' + w)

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
