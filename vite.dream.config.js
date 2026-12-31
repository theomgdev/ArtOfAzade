import gallery from './vite.config.js'

export default {
  ...gallery,
  root:'dus',
  publicDir:false,
  build:{...gallery.build,outDir:'../dist/dus',emptyOutDir:true}
}
