#!/usr/bin/env node
/**
 * sync-install.mjs — 仓库 → ~/.dsh/skills/jailbreak-skill
 * 先查重名（.bak 副本会造成注册冲突），再全量镜像。
 * 安装位若是本仓库的链接（junction），提示后退出。
 */
import { readdirSync, readFileSync, copyFileSync, mkdirSync, statSync, existsSync, realpathSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'

const repo = dirname(dirname(fileURLToPath(import.meta.url)))
const inst = join(homedir(), '.dsh', 'skills', 'jailbreak-skill')

if (!existsSync(inst)) { console.error('安装位不存在: ' + inst); process.exit(1) }
if (realpathSync(inst) === realpathSync(repo)) { console.log('安装位是本仓库的链接，无需同步'); process.exit(0) }

const skillsDir = join(homedir(), '.dsh', 'skills')
const names = new Map()
for (const d of readdirSync(skillsDir)) {
  const p = join(skillsDir, d, 'SKILL.md')
  if (!existsSync(p)) continue
  const m = readFileSync(p, 'utf8').match(/^name:\s*(\S+)/m)
  if (m) { if (!names.has(m[1])) names.set(m[1], []); names.get(m[1]).push(d) }
}
for (const [n, dirs] of names) if (dirs.length > 1) console.error('重名警告: name: ' + n + ' 出现在 ' + dirs.join(', '))

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === 'node_modules') continue
    const p = join(dir, e.name)
    if (e.isDirectory()) walk(p, out); else out.push(p)
  }
  return out
}
let n = 0
for (const f of walk(repo)) {
  const rel = relative(repo, f)
  const dst = join(inst, rel)
  mkdirSync(dirname(dst), { recursive: true })
  copyFileSync(f, dst)
  n++
}
console.log('已同步 ' + n + ' 个文件 → ' + inst)
