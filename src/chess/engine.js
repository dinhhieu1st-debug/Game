import { Chess } from './rules.js'
export function engine() {
  let worker, pending
  function stop() {
    worker?.terminate()
    worker = null
    pending?.(null)
    pending = null
  }
  function search(fen, level = 10, analysis = false) {
    stop()
    return new Promise((resolve) => {
      let ready = false,
        score = 0,
        depth = 0,
        start = performance.now()
      const finish = (data) => {
        clearTimeout(timer)
        pending = null
        worker?.terminate()
        worker = null
        resolve(data)
      }
      const timer = setTimeout(() => finish({ error: true }), 16000)
      pending = finish
      try {
        worker = new Worker('/chess/stockfish-17.1-lite-single-03e3232.js')
      } catch {
        finish({ error: true })
        return
      }
      const send = (msg) => worker.postMessage(msg)
      worker.onerror = (e) => {
        e.preventDefault()
        finish({ error: true })
      }
      worker.onmessage = ({ data }) => {
        if (data === 'uciok') {
          send('setoption name Skill Level value ' + Math.round(((level - 1) * 20) / 9))
          send('isready')
        } else if (data === 'readyok' && !ready) {
          ready = true
          send('position fen ' + fen)
          send('go depth ' + (analysis ? 14 : level + 2) + ' movetime ' + (analysis ? 950 : level * 110))
        } else if (data.startsWith('info depth')) {
          const m = data.match(/depth (\d+).*score (cp|mate) (-?\d+)/)
          if (m) {
            depth = +m[1]
            score =
              (m[2] === 'cp' ? +m[3] / 100 : Math.sign(+m[3]) * 100) * (fen.split(' ')[1] === 'w' ? 1 : -1)
          }
        } else if (data.startsWith('bestmove')) {
          const uci = data.split(' ')[1]
          const valid = new Chess(fen).moves({ verbose: true }).find((m) => m.lan === uci)
          finish(
            valid
              ? { uci, score, depth, ms: Math.round(performance.now() - start), san: valid.san }
              : { error: true },
          )
        }
      }
      send('uci')
    })
  }
  return { stop, search }
}
export function sound(options) {
  let ctx
  function play(note) {
    if (!options.volume || window.GameUI?.prefs.sound === false) return
    try {
      ctx ??= new AudioContext()
      if (ctx.state === 'suspended') ctx.resume()
      const osc = ctx.createOscillator(),
        volume = ctx.createGain(),
        t = ctx.currentTime
      osc.frequency.setValueAtTime(note, t)
      osc.frequency.exponentialRampToValueAtTime(note * 0.48, t + 0.09)
      volume.gain.setValueAtTime((0.17 * options.volume) / 100, t)
      volume.gain.exponentialRampToValueAtTime(0.001, t + 0.115)
      osc.connect(volume).connect(ctx.destination)
      osc.start()
      osc.stop(t + 0.12)
    } catch {}
  }
  return { play, close: () => ctx?.close() }
}
