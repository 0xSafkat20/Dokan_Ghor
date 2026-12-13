import {defineConfig} from 'vite'
export default defineConfig({
  build:{rollupOptions:{input:["index.html","store.html"]}},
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
