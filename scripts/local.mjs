import {spawn} from "node:child_process"
import {existsSync} from "node:fs"
import {join} from "node:path"
const jar="apps/api/target/dokan_ghor.jar"
if(!existsSync(jar))throw Error("Build the application with npm run local:build first.")
const env={...process.env,SERVER_ADDRESS:"127.0.0.1",SERVER_PORT:process.env.SERVER_PORT||"5193"}
for(const name of ["SPRING_DATASOURCE_URL","SPRING_DATASOURCE_USERNAME","SPRING_DATASOURCE_PASSWORD"]){
 if(!env[name])throw Error("Missing "+name+". See README.md for local setup.")
}
const java=env.JAVA_HOME?join(env.JAVA_HOME,"bin",process.platform==="win32"?"java.exe":"java"):"java"
const app=spawn(java,["-jar",jar],{env,stdio:"inherit"})
app.on("error",e=>{console.error(e.message);process.exitCode=1})
app.on("exit",code=>{process.exitCode=code??1})
