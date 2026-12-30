// Unified 2-level Vietnamese Rules Guide Dialog (Quick Guide & Full Rules)
// Reads directly from public/js/rulesets.js (Single Source of Truth).
// Never displays internal technical terms, never interrupts active online clocks or rooms.
import { getRuleset } from './rulesets.js'

let modal = null

function ensureModal() {
  if (modal) return modal
  modal = document.createElement('dialog')
  modal.id = 'rulesGuideDialog'
  modal.className = 'rules-guide-dialog'
  modal.setAttribute('aria-labelledby', 'rulesGuideTitle')
  modal.innerHTML = `
    <header class="rules-guide-head">
      <div>
        <h2 id="rulesGuideTitle">Luật chơi</h2>
        <small id="rulesGuideMeta"></small>
      </div>
      <button type="button" class="ui-icon rules-guide-close" aria-label="Đóng">×</button>
    </header>
    <div class="rules-guide-tabs" role="tablist">
      <button type="button" role="tab" class="rules-tab active" data-mode="quick" aria-selected="true">Hướng dẫn nhanh</button>
      <button type="button" role="tab" class="rules-tab" data-mode="full" aria-selected="false">Luật đầy đủ</button>
    </div>
    <div class="rules-guide-body"></div>
    <footer class="rules-guide-foot">
      <span id="rulesGuideVersion"></span>
      <button type="button" class="primary rules-guide-done">Đã hiểu</button>
    </footer>
  `
  document.body.append(modal)
  modal.querySelector('.rules-guide-close').onclick = () => modal.close()
  modal.querySelector('.rules-guide-done').onclick = () => modal.close()
  modal.addEventListener('click', e => {
    if (e.target === modal) modal.close()
  })
  return modal
}

function addSection(parent, heading, text) {
  if (!text) return
  const sec = document.createElement('section')
  sec.className = 'rules-sec'
  const h = document.createElement('h3')
  h.textContent = heading
  const p = document.createElement('p')
  p.textContent = text
  sec.append(h, p)
  parent.append(sec)
}

export function openRulesModal(gameId, initialMode = 'quick') {
  const rs = getRuleset(gameId)
  if (!rs) return false
  const dlg = ensureModal()
  const titleEl = dlg.querySelector('#rulesGuideTitle')
  const metaEl = dlg.querySelector('#rulesGuideMeta')
  const bodyEl = dlg.querySelector('.rules-guide-body')
  const verEl = dlg.querySelector('#rulesGuideVersion')
  const tabs = [...dlg.querySelectorAll('.rules-tab')]

  const playersText = rs.minPlayers === rs.maxPlayers
    ? `${rs.minPlayers} người chơi`
    : rs.maxPlayers >= 50 ? 'Bàn chung nhiều người' : `${rs.minPlayers}–${rs.maxPlayers} người chơi`
  titleEl.textContent = `Luật chơi · ${rs.displayName}`
  metaEl.textContent = playersText
  verEl.textContent = `Phiên bản luật: ${rs.rulesetId} (v${rs.rulesetVersion})`

  function renderMode(mode) {
    tabs.forEach(t => {
      const active = t.dataset.mode === mode
      t.classList.toggle('active', active)
      t.setAttribute('aria-selected', String(active))
    })
    bodyEl.replaceChildren()
    if (mode === 'quick') {
      addSection(bodyEl, '1. Tóm tắt nhanh', rs.quickGuide)
      addSection(bodyEl, '2. Mục tiêu chiến thắng', rs.winConditions)
      addSection(bodyEl, '3. Lượt chơi & Hành động chính', `${rs.turnOrder} ${rs.legalActions}`)
      addSection(bodyEl, '4. Ví dụ minh họa', rs.example)
    } else {
      addSection(bodyEl, '1. Giới thiệu', rs.quickGuide)
      addSection(bodyEl, '2. Mục tiêu', rs.winConditions)
      addSection(bodyEl, '3. Số người chơi', playersText)
      addSection(bodyEl, '4. Chuẩn bị', rs.setup)
      addSection(bodyEl, '5. Cách chơi từng lượt', rs.turnOrder)
      addSection(bodyEl, '6. Hành động hợp lệ', rs.legalActions)
      addSection(bodyEl, '7. Hành động bị cấm', rs.invalidActions)
      addSection(bodyEl, '8. Luật đặc biệt', rs.specialRules)
      addSection(bodyEl, '9. Cách tính điểm', rs.scoring)
      addSection(bodyEl, '10. Điều kiện chiến thắng', rs.winConditions)
      addSection(bodyEl, '11. Điều kiện hòa', rs.drawConditions)
      addSection(bodyEl, '12. Hết giờ & Mất kết nối', `${rs.timeoutPolicy} ${rs.disconnectPolicy}`)
      addSection(bodyEl, '13. Ví dụ minh họa', rs.example)
      addSection(bodyEl, '14. Phiên bản & Nguồn luật', `${rs.rulesetId} v${rs.rulesetVersion} · ${rs.source}`)
    }
    bodyEl.scrollTop = 0
  }

  tabs.forEach(t => { t.onclick = () => renderMode(t.dataset.mode) })
  renderMode(initialMode)
  ;(document.fullscreenElement || document.body).append(dlg)
  if (!dlg.open) dlg.showModal()
  return true
}

if (typeof window !== 'undefined') {
  window.openRulesModal = openRulesModal
}
