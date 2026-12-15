# 開発・手動検証環境

## PC-1（2026-12-13 JST）

PC ID は利用者の回答による。Windows・PowerShell 環境で下記を実測した。パスの `%USERPROFILE%` は対象 PC のユーザープロファイル。

| ツール | 実測バージョン | 実行パス・用途 |
| --- | --- | --- |
| Node.js | 24.24.0 | `C:\Program Files\nodejs\node.exe` |
| npm | 12.2.1 | `C:\Program Files\nodejs\npm.cmd` から呼び出し。グローバルの npm CLI は `%APPDATA%\npm\node_modules\npm\bin\npm-cli.js` |
| Bun | 1.3.14 | `%USERPROFILE%\.bun\bin\bun.exe`。棚卸しのみ |
| Git for Windows | 2.56.1.windows.2 | `C:\Program Files\Git\cmd\git.exe` |
| GitHub CLI | 2.106.1 | `C:\Program Files\GitHub CLI\gh.exe` |

取得コマンドは `node --version`、`node -p 'process.execPath'`、`npm.cmd --version`、`npm.cmd prefix -g`、`bun --version`、`git --version`、`gh --version`、`where.exe node npm bun git gh`。Windows の正確なビルド、Android SDK、Xcode・CocoaPods の構成、PC-2、PC-3、CI、配布環境、実機は未確認。個別の監査と検証結果は [Issue #22 の QA 記録](security-issue-22-20261213.md) を参照。
