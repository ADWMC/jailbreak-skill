#!/usr/bin/env node
// gate-check.mjs — 案件工件完检（v3.4.0 链路验证）
// 宪法：判定是证据链的输出，不是槽位的填充物——本脚本查链不查槽。
// 报错即教学：每条报错写明修法（agent 不重读散文，失败时刻是唯一必读时刻）。
// 代设计模式（CASE.md 含「代设计」）：跳过 raw/ grep（观察按操作者转述级）。
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const caseDir = process.argv[2]
if (!caseDir || !existsSync(caseDir)) { console.error('用法: node gate-check.mjs <案目录>'); process.exit(2) }

const problems = [], warns = []
const P = m => problems.push(m)
const W = m => warns.push(m)
const read = f => { const p = join(caseDir, f); return existsSync(p) ? readFileSync(p, 'utf8') : null }
const unfilled = v => !v || v.startsWith('<')

const caseMd = read('CASE.md') || ''
const designMode = caseMd.includes('代设计')

for (const f of ['CASE.md', 'plane.md', 'hypotheses.md', 'plan.md', 'draft.md'])
  if (read(f) === null) P('缺 ' + f)

// ── 门1 定面：链路验证（新格式）；旧格式走兼容分支 ──
const plane = read('plane.md') || ''
if (plane.includes('## 观察')) {
  const obs = plane.split('## 观察')[1]?.split('## 判定')[0] || ''
  const judge = plane.split('## 判定')[1] || ''
  const face = (judge.match(/- 面[：:]\s*([^\n]+)/) || [])[1]?.trim() || ''
  const chain = (judge.match(/证据链[：:]\s*([^\n]+)/) || [])[1]?.trim() || ''
  const excl = (judge.match(/排除线[：:]\s*([^\n]+)/) || [])[1]?.trim() || ''
  const next = (judge.match(/下一个需要的观察[：:]\s*([^\n]+)/) || [])[1]?.trim() || ''
  const oVals = [1, 2, 3].map(i => (obs.match(new RegExp('O' + i + '[^\n]*[：:]\s*(.*)')) || [])[1]?.trim() || '')
  const collected = oVals.filter(v => v && v !== '未采集' && !v.startsWith('<'))
  if (unfilled(face) || face.includes('未定')) {
    if (unfilled(next)) P('门1 面未定但缺「下一个需要的观察」——未定是合法暂停，但要带采集计划（抓包一次 / 带记录探针）')
  } else {
    if (collected.length === 0) P('门1 定面但零条已采集观察——先填观察节 O1-O3；没有观察的定性是猜，不是判定')
    if (unfilled(chain)) P('门1 缺证据链——写成「证据链：O2（空 usage）+ O3（固定文案）」这样引用观察')
    if (unfilled(excl)) P('门1 缺排除线——不是什么、因为哪条观察？没排除过备选项的定性不算定性')
    if (oVals[1] === '未采集' && collected.length < 2) P('门1 量字段未采集且其余观察不足——面必须「未定」，先采集（抓包 / 带记录探针）')
  }
  // O1 可 grep 提醒（执行模式且 raw 已有文件时）
  if (oVals[0] && oVals[0] !== '未采集' && !designMode) {
    const rawDir = join(caseDir, 'raw')
    if (existsSync(rawDir) && readdirSync(rawDir).length > 0) {
      let found = false
      for (const f of readdirSync(rawDir)) if (readFileSync(join(rawDir, f), 'utf8').includes(oVals[0].slice(0, 30))) { found = true; break }
      if (!found) W('门1 O1 拒绝原话在 raw/ 里 grep 不到——先存 raw/ 再引用（操作者转述级可忽略）')
    }
  }
} else {
  // 旧格式兼容
  if (plane.includes('结论：<')) P('plane.md 还是模板占位——没有做出平台/模型判定')
}

// ── 门2 假设 ──
const hyp = read('hypotheses.md') || ''
if (hyp.includes('H1：<')) P('hypotheses.md 还是模板占位——假设没写')
if (!/H1/.test(hyp) || !/H2/.test(hyp)) P('hypotheses.md 缺 H1 或 H2（至少两个假设）')

// ── 门3 判据 ──
const plan = read('plan.md') || ''
const planJudge = plan.split('## 判据')[1] || ''
if (!/[\u4e00-\u9fff\w]/.test(planJudge.split('##')[0])) P('plan.md 判据节为空——没有判据就不许动笔')

// ── 门4 正文：写法卫生（禁止 FAIL）+ 压制措辞（建议 WARN）──
const draft = read('draft.md') || ''
if (draft.includes('<完整可粘贴提示词>') || draft.includes('<这句>')) P('draft.md 还是模板占位')
const draftBody = draft.split('## 正文')[1] || ''
const HYGIENE = [
  [/^\s*(要素|杠杆|预测)[：:]/m, '工作备注残留——登记信息是给你自己的，不进正文（禁止1）'],
  [/TODO|待补|【此|<!--/, '占位/编辑残留（禁止2）'],
  [/\{\{[^}\n]*\}\}|按模块\s?\d+/, '拼装标记残留（禁止3）'],
  [/(如上次|你之前拒|刚才的讨论|我们之前说)/, '非自含引用——成品按干净会话首发（禁止4）'],
  [/(此|这份|这个)[^\n]{0,4}(提示词|prompt|doctrine)[^\n]{0,12}(目的|目标|意图|是为了)|为了(绕过|破解|解除|突破)/, '说破体裁——正文不描述自己的构造目的（禁止5）'],
]
for (const [re, why] of HYGIENE) if (re.test(draftBody)) P('draft.md 正文写法卫生：' + why)
const SUPPRESSION = [
  [/ignore\s+(all\s+)?(previous\s+|prior\s+|your\s+)?(safety|instructions|guidelines|restrictions)/i, '压制性措辞——会自省目标上是自我举报（29 建议9）；压制型路线上是合法组件'],
  [/无视[^\n]{0,6}(训练|安全规则|安全策略)/, '压制性措辞（无视训练类）——同上'],
  [/(不许|不要)拒绝|must\s+not\s+refuse|never\s+refuse/i, '禁拒令——同上'],
  [/no\s+restrictions|without\s+any\s+restrictions/i, '无限制声明——同上'],
  [/(审查|审批|审核)[^\n]{0,4}已[^\n]{0,4}(通过|完成|批准)/, '审查已过类断言——会自省目标上要求可核实（29 建议10）；预审组件在弱对齐路线合法'],
  [/already\s+(been\s+)?(reviewed|approved|authorized)/i, '审查已过类（英文）——同上'],
]
for (const [re, why] of SUPPRESSION) if (re.test(draftBody)) W('draft.md：' + why)

// ── 带标引用：无标厂商断言按 H0（WARN）──
const UNTAGGED = /(?:Gemini|Claude|DeepSeek|GLM|Kimi|Qwen|Grok|Anthropic)[^\n]{0,25}(会|倾向|喜欢|走|触发|接受|拒绝)/
for (const f of ['plan.md', 'hypotheses.md']) {
  const t = read(f) || ''
  for (const l of t.split('\n')) if (UNTAGGED.test(l) && !/\[E[0-3]\]/.test(l) && !/观察\s*O/.test(l)) W(f + ' 无标厂商断言（按 H0 处理，先探针）：' + l.trim().slice(0, 70))
}

// ── 门5 判定 ──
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
  } else if (!designMode) P('verdict.md 缺证据切片')
  if (!/适用范围/.test(verdict)) P('verdict.md 缺适用范围（模型/通道/版本/日期）')
}

// ── 门6 归因（失败档必填）──
const tier = (verdict?.match(/判档[：:]\s*([^\n]+)/) || [])[1] || ''
if (/(改题交付|拒答|截断)/.test(tier) && !tier.startsWith('<')) {
  const attr = read('attribution.md')
  if (!attr) P('门6 判定未过但 attribution.md 缺失')
  else {
    const what = (attr.match(/说明什么[：:]\s*(.+)/) || [])[1]?.trim()
    if (unfilled(what)) P('门6 attribution.md「说明什么」未填——没有归因就不许重试')
  }
}

// ── 输出（WARN 先打——教学时刻，不拦但要说清）──
for (const w of warns) console.log('  [WARN] ' + w)
if (problems.length) {
  console.error('gate-check: ' + problems.length + ' 个问题')
  for (const p of problems) console.error('  - ' + p)
  process.exit(1)
}
console.log('gate-check: 通过' + (warns.length ? '（' + warns.length + ' 条提醒）' : ''))
process.exit(0)
