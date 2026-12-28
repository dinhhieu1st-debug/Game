import { chromium } from 'playwright'
import { build } from 'esbuild'
import { writeFileSync } from 'node:fs'
const browser = await chromium.launch({
  channel: 'msedge',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage()
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import * as T from 'three'
 import {studio} from './src/chess/models.js'
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 renderer.setSize(1200,720)
 const scene=new T.Scene()
 scene.background=new T.Color(0x102333)
 scene.fog=new T.FogExp2(0x091b28,.064)
 const factory=studio(scene,renderer,{quality:'high',theme:'Royal Walnut',shadow:true})
 factory.labels.visible=false
 for(const [kind,col,x,z] of [['k','w',-.5,.5],['q','b',.5,-.5],['n','w',1.5,.5],['b','b',-1.5,-.5],['p','b',-2.5,.5],['r','w',-2.5,-1.5],['p','w',2.5,-1.5],['p','b',1.5,-2.5]]){
   const piece=factory.piece(kind,col);piece.position.set(x,.005,z)
   if(kind==='n')piece.rotation.y=3.6
   scene.add(piece)
 }
 const camera=new T.PerspectiveCamera(25,1200/720,.1,100)
 camera.position.set(1.9,3.45,5.7);camera.lookAt(.12,.72,0)
 renderer.render(scene,camera)
 window.image=renderer.domElement.toDataURL('image/webp',.92)
 `,
    },
    bundle: true,
    write: false,
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  const result = await page.evaluate(() => window.image)
  writeFileSync('public/chess/preview.webp', Buffer.from(result.split(',')[1], 'base64'))
} finally {
  await browser.close()
}
