const path=require('node:path')
const {runTests}=require('@vscode/test-electron')
const extensionDevelopmentPath=path.resolve(__dirname,'..')
runTests({extensionDevelopmentPath,extensionTestsPath:path.join(__dirname,'vscode-host.cjs'),
 ...(process.env.VSCODE_EXECUTABLE_PATH?{vscodeExecutablePath:process.env.VSCODE_EXECUTABLE_PATH}:{}),
 launchArgs:['--disable-extensions','--skip-welcome',path.join(extensionDevelopmentPath,'dados/vinculos')]
}).catch(err=>{console.error(err.message);process.exitCode=1})
