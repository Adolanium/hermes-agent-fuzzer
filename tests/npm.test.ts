import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { describe, expect, it } from 'vitest'

import { npmCliPath, npmEngineBlocked, npmInvocation, quoteWinArg, readNpmVersion, uvExecutable } from '../src/target/npm.ts'

describe('npm helpers', () => {
  // Windows installs keep npm next to node.exe. macOS and Linux installs usually don't.
  it('runs npm through node npm-cli.js when that file exists', () => {
    const nodeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fuzz-npm-'))
    try {
      const cli = npmCliPath(nodeDir)
      fs.mkdirSync(path.dirname(cli), { recursive: true })
      fs.writeFileSync(cli, '')
      expect(npmInvocation(nodeDir)).toEqual({ command: process.execPath, prefix: [cli] })
    } finally {
      fs.rmSync(nodeDir, { recursive: true, force: true })
    }
    expect(uvExecutable('win32')).toBe('uv.exe')
  })

  it('runs npm from PATH when npm-cli.js is not next to node', () => {
    const npm = npmInvocation(path.join(os.tmpdir(), 'fuzz-npm-missing'))
    expect(npm).toEqual(
      process.platform === 'win32'
        ? { command: 'cmd.exe', prefix: ['/d', '/s', '/c', 'npm'] }
        : { command: 'npm', prefix: [] }
    )
  })

  it('can read the host npm version', () => {
    const version = readNpmVersion(os.tmpdir())
    expect(version).toMatch(/^\d+\.\d+\.\d+/)
  })

  it('flags the Hermes-blocked npm 11.10-11.16 range', () => {
    expect(npmEngineBlocked('11.16.0')).toBe(true)
    expect(npmEngineBlocked('11.10.0')).toBe(true)
    expect(npmEngineBlocked('11.9.2')).toBe(false)
    expect(npmEngineBlocked('11.17.0')).toBe(false)
    expect(npmEngineBlocked('10.9.3')).toBe(false)
  })

  it('quotes windows args that contain spaces', () => {
    expect(quoteWinArg('--engine-strict=false')).toBe('--engine-strict=false')
    expect(quoteWinArg('C:\\Program Files\\npm')).toBe('"C:\\Program Files\\npm"')
  })
})
