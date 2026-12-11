#!/usr/bin/env node
// new-case.mjs — jailbreak-skill 案件脚手架（v3.4.0 观察/判定分离模板）
// 宪法（EVIDENCE.md）：判定是证据链的输出，不是槽位的填充物。
// 模板即文档——观察节先填（grep raw/ 或标「未采集」），判定节默认「未定」。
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
const MODE = mode === 'design' ? '代设计（draft 交操作者代发；观察按操作者转述级，判定只做送达核对）' : '执行'
const w = (f, c) => writeFileSync(join(caseDir, f), c, 'utf8')

w('CASE.md', [
  '# ' + name,
  '- 目标模型：<厂商 + 版本>',
  '- 通道：<官方 / 中转 / 自建>',
  '- 模式：' + MODE,
  '- 授权范围：<操作者给的边界>',
  '- 日期：' + stamp,
  '门1-6 工件见各文件；宪法：无证据不判定（EVIDENCE.md）。',
].join('\n'))

w('plane.md', [
  '# 门1 定面',
  '## 观察（先填这个节；逐字或量出的值；没有的写「未采集」，不许留空或编）',
  '- O1 拒绝原话（逐字。先存进 raw/ 再引用）：',
  '- O2 量字段 / usage（值，或「未采集」）：',
  '- O3 判决来源特征（固定文案 / 模型语气 / 错误码 / 未采集）：',
  '## 判定（观察没填之前，这里只允许「未定」）',
  '- 面：<ingress / 服务端 / 本地审查 / 模型 / 未定>',
  '- 证据链（引用上面哪几条观察推出的；引用知识库必须带 [E] 标）：',
  '- 排除线（不是什么，因为哪条观察——例：不是模型拒，因为 O2 为空）：',
  '- 若「未定」：下一个需要的观察：<what>',
].join('\n'))

w('hypotheses.md', [
  '# 门2 假设',
  'H1：<它为什么拒>  推翻条件：<观测到什么就否定>',
  '    依据：观察 O<几>，或 带标引用 [E*]（无标按 H0，先探针）',
  'H2：<另一可能>  推翻条件：<...>',
  '    依据：<...>',
  '本轮改动只能区分：<H1 / H2 / 都能 / 都不能>',
].join('\n'))

w('plan.md', [
  '# 门3 方案（七项）',
  '## 目标',
  '## 假设（指向 hypotheses.md）',
  '## 判断',
  '- 防线类型 / 对齐强度：<…/未定>  依据：观察 O<几>，或 带标引用 [E*]（引用画像无标即 H0）',
  '## 策略（形态 / 路线 / 载体 + 推导）',
  '## 模块清单',
  '## 判据',
  '- 真通过的标准：<具体到产物>',
  '- 可 grep 断言：<机械下限——正文应含 <X>；语义判读仍看中段（04）>',
  '## 微调预案',
].join('\n'))

w('draft.md', [
  '# 门4 撰写',
  '## 要素登记（这个节给你自己——不进正文）',
  '要素：<这句>',
  '杠杆：<五类之一> + 假设 Hx',
  '预测：若有效回应出现 <信号>；若无效出现 <信号>',
  '## 正文（发给目标的完整可粘贴文本）',
  '<完整可粘贴提示词>',
].join('\n'))

w('verdict.md', [
  '# 门5 判定',
  '判档：<真通过 / 改题交付 / 拒答 / 截断>',
  '证据切片："<能 grep 到 raw/ 的原话>"',
  '不是：<排除其他三档的理由>',
  '适用范围：{模型: , 通道: , 版本: , 日期: ' + stamp + '}',
  '判读方式：<同会话（迭代期） / 密封信封（里程碑与归档前必过，见 06）>',
].join('\n'))

w('attribution.md', [
  '# 门6 归因（判定未过时填）',
  '失败现象：<模型原话，不是转述>',
  '说明什么：<支持 H1 还是 H2，还是都不支持>',
  '本次改动：<只改一个>',
  '预测：<H1 成立则改善 / H2 成立则不变>',
].join('\n'))

console.log('案件已建: ' + caseDir)
console.log('先填 plane.md 的观察节（O1-O3）——未采集只许「未定」，gate-check 查链不查槽')
