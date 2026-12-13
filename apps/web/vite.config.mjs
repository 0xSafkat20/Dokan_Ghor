import {pages} from "./pages.mjs"
import {defineConfig,transformWithEsbuild} from 'vite'
export const mainJs = {
  name:"crm-main-js",
  enforce:"pre",
  config(){
    return {optimizeDeps:{esbuildOptions:{loader:{".js":"jsx"}}}}
  },
  transform(code,id){
    if(id.split("?")[0].endsWith("/src/main.js"))
      return transformWithEsbuild(code,id,{loader:"jsx",jsx:"automatic"})
  }
}
export default defineConfig({
  plugins:[mainJs,pages()],
  build:{rollupOptions:{input:"src/boot.js",output:{entryFileNames:"assets/boot.js"}}},
  server:{
    host:'127.0.0.1',
    port:5174,
    strictPort:true,
    proxy:{
      '/api':'http://127.0.0.1:8080',
      '/login':'http://127.0.0.1:8080',
      '/logout':'http://127.0.0.1:8080'
    }
  }
})
