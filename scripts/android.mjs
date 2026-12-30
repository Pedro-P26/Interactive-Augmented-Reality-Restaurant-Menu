import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, writeFile, copyFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root=resolve(fileURLToPath(new URL('../',import.meta.url)));
const action=process.argv[2] ?? 'sync';
const run=(file,args,extra={})=>execFileSync(file,args,{cwd:root,stdio:'inherit',...extra});
const cli=join(root,'node_modules/@capacitor/cli/bin/capacitor');
if (!existsSync(cli)) throw new Error('Executa npm install antes de preparar a aplicação Android.');
run(process.execPath,['scripts/build.mjs']);
run(process.execPath,[cli,'sync','android']);
if (action==='sync') process.exit(0);
if (action!=='build') throw new Error('Usa sync ou build.');

const windows=process.platform==='win32';
const studioJdk=windows ? 'C:/Program Files/Android/Android Studio/jbr' : '/Applications/Android Studio.app/Contents/jbr/Contents/Home';
const candidates=[process.env.JAVA_HOME,studioJdk].filter(Boolean);
const javaHome=candidates.find(path=>{
  const java=join(path,'bin',windows?'java.exe':'java');
  if (!existsSync(java)) return false;
  const version=spawnSync(java,['-version'],{encoding:'utf8'});
  const match=(version.stderr+version.stdout).match(/version "(\d+)/);
  return version.status===0 && match && Number(match[1])>=21;
});
if (!javaHome) throw new Error('A compilação exige JDK 21. Define JAVA_HOME ou instala o JDK fornecido com Android Studio.');
const sdk=process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || (windows ? join(homedir(),'AppData/Local/Android/Sdk') : join(homedir(),'Android/Sdk'));
if (!existsSync(join(sdk,'platforms/android-35/android.jar'))) throw new Error('Instala Android SDK Platform 35 e Build Tools 35 pelo SDK Manager do Android Studio.');
await writeFile(join(root,'android/local.properties'),`sdk.dir=${sdk.replaceAll('\\','/')}\n`);
const env={...process.env,JAVA_HOME:javaHome,ANDROID_HOME:sdk};
if (windows) {
  run(process.env.ComSpec || 'cmd.exe',['/d','/c','.\\gradlew.bat assembleDebug --no-daemon --console=plain'],{cwd:join(root,'android'),env});
} else run(join(root,'android/gradlew'),['assembleDebug','--no-daemon','--console=plain'],{cwd:join(root,'android'),env});
await mkdir(join(root,'releases'),{recursive:true});
const apk=join(root,'releases/cantinho-do-pedro-debug.apk');
await copyFile(join(root,'android/app/build/outputs/apk/debug/app-debug.apk'),apk);
console.log(`APK Android pronto: ${apk}`);
