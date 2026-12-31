import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  plugins:[
    viteSingleFile(),
    {
      name:'embed-font-licenses',
      enforce:'post',
      transformIndexHtml(html) {
        const license=readFileSync('FONT-LICENSE.txt','utf8')
        return html.replace('</body>', '<template id="font-licenses">'+license+'</template></body>')
      }
    }
  ],
  base:'./',
  build:{ target:'es2022' }
})
