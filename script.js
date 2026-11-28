const nodesLayer = document.getElementById("nodes-layer");
const wiresLayer = document.getElementById("wires-layer");
const canvasContainer = document.getElementById("canvas-container");

let nodes = [];
let edges = [];
let selectedNodeId = null;
let pendingPort = null; // { nodeId, side }
let nextBlockNum = 1;
let nextJunctionNum = 1;
let isDirectedMode = false; // false: çift yönlü, true: tek yönlü ok

function initTerminals() {
  nodes = [
    { id: "START", label: "GİRİŞ", x: 45, y: 220, r: 1.0, type: "start" },
    { id: "END", label: "ÇIKIŞ", x: 680, y: 220, r: 1.0, type: "end" }
  ];
  edges = [];
  nextBlockNum = 1;
  nextJunctionNum = 1;
  selectedNodeId = null;
  pendingPort = null;
  clearSimulationVisuals();
  render();
}

function addBlock(x = 240, y = 180, r = 0.9, customLabel = null) {
  const id = "B" + Date.now() + "_" + Math.random().toString(36).slice(2, 5);
  const label = customLabel || `${nextBlockNum++}`;
  nodes.push({ id, label, x, y, r, type: "block" });
  render();
  return id;
}

function addJunction(x = 340, y = 150, customLabel = null) {
  const id = "J" + Date.now() + "_" + Math.random().toString(36).slice(2, 5);
  const label = customLabel || `J${nextJunctionNum++}`;
  nodes.push({ id, label, x, y, r: 1.0, type: "junction" });
  render();
  return id;
}

function addEdge(fromNode, fromSide, toNode, toSide, directed = isDirectedMode) {
  if (fromNode === toNode) return;
  const exists = edges.some(
    e =>
      (e.fromNode === fromNode && e.toNode === toNode) ||
      (!directed && !e.directed && e.fromNode === toNode && e.toNode === fromNode)
  );
  if (!exists) {
    edges.push({
      id: "E" + Math.random().toString(36).slice(2, 8),
      fromNode,
      fromSide,
      toNode,
      toSide,
      directed
    });
  }
}

function getPortCoords(nodeId, side) {
  const node = nodes.find(n => n.id === nodeId);
  if (!node) return { x: 0, y: 0 };

  if (node.type === "junction") {
    return { x: node.x + 11, y: node.y + 11 };
  }

  const w = node.type === "block" ? 106 : 72;
  const h = node.type === "block" ? 60 : 48;

  switch (side) {
    case "left": return { x: node.x, y: node.y + h / 2 };
    case "right": return { x: node.x + w, y: node.y + h / 2 };
    case "top": return { x: node.x + w / 2, y: node.y };
    case "bottom": return { x: node.x + w / 2, y: node.y + h };
    default: return { x: node.x + w / 2, y: node.y + h / 2 };
  }
}

function render() {
  renderNodes();
  renderWires();
  updateInspector();
}

function renderNodes() {
  nodesLayer.innerHTML = "";

  nodes.forEach(node => {
    const el = document.createElement("div");
    let cls = "node";
    if (node.type === "start" || node.type === "end") cls += " terminal";
    if (node.type === "junction") cls += " junction";
    if (node.id === selectedNodeId) cls += " selected";
    if (node.simState === "ok") cls += " sim-ok";
    if (node.simState === "fail") cls += " sim-fail";

    el.className = cls;
    el.style.left = node.x + "px";
    el.style.top = node.y + "px";

    if (node.type === "junction") {
      el.innerHTML = `<div class="node-title">${node.label}</div>`;
    } else if (node.type === "block") {
      el.innerHTML = `
        <div class="node-title">${node.label}</div>
        <div class="node-rel">R = ${node.r.toFixed(2)}</div>
      `;
    } else {
      el.innerHTML = `<div class="node-title">${node.label}</div>`;
    }

el.addEventListener("pointerdown", e => {
      if (e.target.classList.contains("port")) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;

      e.preventDefault();
      el.setPointerCapture(e.pointerId);

      selectedNodeId = node.id;
      updateInspector();

      const startX = e.clientX - node.x;
      const startY = e.clientY - node.y;

      function onPointerMove(ev) {
        node.x = Math.max(10, ev.clientX - startX);
        node.y = Math.max(10, ev.clientY - startY);
        el.style.left = node.x + "px";
        el.style.top = node.y + "px";
        renderWires();
      }

      function finishDrag(ev) {
        if (el.hasPointerCapture(ev.pointerId)) {
          el.releasePointerCapture(ev.pointerId);
        }
        el.removeEventListener("pointermove", onPointerMove);
        el.removeEventListener("pointerup", finishDrag);
        el.removeEventListener("pointercancel", finishDrag);
        renderWires();
        updateInspector();
      }

      el.addEventListener("pointermove", onPointerMove);
      el.addEventListener("pointerup", finishDrag);
      el.addEventListener("pointercancel", finishDrag);
    });

    const sides =
      node.type === "start" ? ["right"] :
      node.type === "end" ? ["left"] :
      node.type === "junction" ? ["center"] :
      ["left", "right", "top", "bottom"];

    sides.forEach(side => {
      const port = document.createElement("div");
      port.className = `port ${side}`;
      if (pendingPort && pendingPort.nodeId === node.id && pendingPort.side === side) {
        port.classList.add("connecting");
      }

      port.addEventListener("click", e => {
        e.stopPropagation();
        if (!pendingPort) {
          pendingPort = { nodeId: node.id, side };
        } else {
          addEdge(pendingPort.nodeId, pendingPort.side, node.id, side, isDirectedMode);
          pendingPort = null;
        }
        render();
      });

      el.appendChild(port);
    });

    nodesLayer.appendChild(el);
  });
}

function renderWires() {
  const defs = wiresLayer.querySelector("defs");
  wiresLayer.innerHTML = "";
  if (defs) wiresLayer.appendChild(defs);

  edges.forEach(edge => {
    const p1 = getPortCoords(edge.fromNode, edge.fromSide);
    const p2 = getPortCoords(edge.toNode, edge.toSide);

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const isVertical = Math.abs(p2.x - p1.x) < 25;
    let d;
    if (isVertical) {
      d = `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;
    } else {
      const dx = Math.abs(p2.x - p1.x) * 0.4;
      d = `M ${p1.x} ${p1.y} C ${p1.x + dx} ${p1.y}, ${p2.x - dx} ${p2.y}, ${p2.x} ${p2.y}`;
    }

    path.setAttribute("d", d);
    path.setAttribute("class", "wire" + (edge.active ? " active-path" : ""));
    if (edge.directed) {
      path.setAttribute("marker-end", edge.active ? "url(#arrow-active)" : "url(#arrow)");
    }
    path.setAttribute("title", "Silmek için tıklayın");

    path.addEventListener("click", () => {
      edges = edges.filter(e => e.id !== edge.id);
      render();
    });

    wiresLayer.appendChild(path);
  });
}

function updateInspector() {
  const emptyMsg = document.getElementById("inspector-empty");
  const form = document.getElementById("inspector-form");
  const blockFields = document.getElementById("block-only-fields");
  const junctionNote = document.getElementById("junction-note");
  const decompBox = document.getElementById("decomp-result");

  const node = nodes.find(n => n.id === selectedNodeId);

  if (!node || node.type === "start" || node.type === "end") {
    emptyMsg.classList.remove("hidden");
    form.classList.add("hidden");
    return;
  }

  emptyMsg.classList.add("hidden");
  form.classList.remove("hidden");
  decompBox.classList.add("hidden");

  document.getElementById("inp-label").value = node.label;

  if (node.type === "junction") {
    blockFields.classList.add("hidden");
    junctionNote.classList.remove("hidden");
  } else {
    blockFields.classList.remove("hidden");
    junctionNote.classList.add("hidden");
    document.getElementById("inp-rel-val").textContent = node.r.toFixed(2);
    document.getElementById("inp-rel-range").value = node.r;
    document.getElementById("inp-rel-num").value = node.r;
  }
}

document.getElementById("inp-label").addEventListener("input", e => {
  const node = nodes.find(n => n.id === selectedNodeId);
  if (node) {
    node.label = e.target.value;
    renderNodes();
  }
});

function setSelectedReliability(val) {
  const node = nodes.find(n => n.id === selectedNodeId);
  if (!node || node.type !== "block") return;
  node.r = Math.min(1, Math.max(0, parseFloat(val) || 0));
  render();
}

document.getElementById("inp-rel-range").addEventListener("input", e => setSelectedReliability(e.target.value));
document.getElementById("inp-rel-num").addEventListener("input", e => setSelectedReliability(e.target.value));

document.getElementById("btn-delete-node").addEventListener("click", () => {
  if (!selectedNodeId) return;
  nodes = nodes.filter(n => n.id !== selectedNodeId);
  edges = edges.filter(e => e.fromNode !== selectedNodeId && e.toNode !== selectedNodeId);
  selectedNodeId = null;
  render();
});

// Düğüm (Junction) ve Yönlü Kablo Destekli Yol Kontrolü
function hasWorkingPath(workingSet) {
  const adj = {};
  nodes.forEach(n => (adj[n.id] = []));

  edges.forEach(e => {
    adj[e.fromNode].push(e.toNode);
    if (!e.directed) {
      adj[e.toNode].push(e.fromNode);
    }
  });

  const visited = new Set(["START"]);
  const queue = ["START"];

  while (queue.length > 0) {
    const curr = queue.shift();
    if (curr === "END") return true;

    for (const nxt of adj[curr]) {
      const targetNode = nodes.find(n => n.id === nxt);
      if (!targetNode) continue;

      const isPassable =
        nxt === "END" ||
        targetNode.type === "junction" ||
        workingSet.has(nxt);

      if (!visited.has(nxt) && isPassable) {
        visited.add(nxt);
        queue.push(nxt);
      }
    }
  }
  return false;
}

function findMinimalPaths(blocks) {
  const n = blocks.length;
  const validMasks = [];

  for (let mask = 0; mask < (1 << n); mask++) {
    const working = new Set();
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) working.add(blocks[i].id);
    }
    if (hasWorkingPath(working)) validMasks.push(mask);
  }

  return validMasks.filter(
    m1 => !validMasks.some(m2 => m2 !== m1 && (m1 & m2) === m2)
  );
}

function calculateExactReliability() {
  clearSimulationVisuals();
  const blocks = nodes.filter(n => n.type === "block");
  const n = blocks.length;

  if (n > 18) {
    alert("Kesin analitik hesaplama için en fazla 18 blok desteklenmektedir.");
    return;
  }

  let totalReliability = 0;
  const totalStates = 1 << n;

  for (let mask = 0; mask < totalStates; mask++) {
    let stateProb = 1.0;
    const working = new Set();

    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) {
        stateProb *= blocks[i].r;
        working.add(blocks[i].id);
      } else {
        stateProb *= (1 - blocks[i].r);
      }
    }

    if (stateProb > 0 && hasWorkingPath(working)) {
      totalReliability += stateProb;
    }
  }

  const minPaths = findMinimalPaths(blocks);

  document.getElementById("res-reliability").textContent = totalReliability.toFixed(6);
  document.getElementById("res-unreliability").textContent = (1 - totalReliability).toFixed(6);
  document.getElementById("res-paths").textContent = `${minPaths.length} adet minimal yol`;
}

// Seçili Bloğu Sabitleyip (x_i = 1 ve x_i = 0) Ayrıştırma Hesabı
function evalWithFixedBlock(targetId, fixedState) {
  const otherBlocks = nodes.filter(n => n.type === "block" && n.id !== targetId);
  const m = otherBlocks.length;
  let probSum = 0;

  for (let mask = 0; mask < (1 << m); mask++) {
    let p = 1.0;
    const working = new Set();

    if (fixedState === 1) working.add(targetId);

    for (let i = 0; i < m; i++) {
      if (mask & (1 << i)) {
        p *= otherBlocks[i].r;
        working.add(otherBlocks[i].id);
      } else {
        p *= (1 - otherBlocks[i].r);
      }
    }

    if (p > 0 && hasWorkingPath(working)) {
      probSum += p;
    }
  }
  return probSum;
}

document.getElementById("btn-decompose").addEventListener("click", () => {
  const target = nodes.find(n => n.id === selectedNodeId && n.type === "block");
  const out = document.getElementById("decomp-result");
  if (!target) return;

  const r1 = evalWithFixedBlock(target.id, 1);
  const r0 = evalWithFixedBlock(target.id, 0);
  const total = target.r * r1 + (1 - target.r) * r0;

  out.classList.remove("hidden");
  out.innerHTML = `
    <strong>Blok ${target.label}</strong> için ayrıştırma:<br/>
    R(x=1) = <b>${r1.toFixed(5)}</b><br/>
    R(x=0) = <b>${r0.toFixed(5)}</b><br/>
    R_sys = <b>${total.toFixed(5)}</b>
  `;
});

function runRandomFailureTest() {
  const blocks = nodes.filter(n => n.type === "block");
  const working = new Set();

  blocks.forEach(b => {
    const alive = Math.random() < b.r;
    b.simState = alive ? "ok" : "fail";
    if (alive) working.add(b.id);
  });

  const systemWorks = hasWorkingPath(working);
  edges.forEach(e => {
    const n1 = nodes.find(n => n.id === e.fromNode);
    const n2 = nodes.find(n => n.id === e.toNode);
    const ok1 = n1 && (n1.type !== "block" || working.has(n1.id));
    const ok2 = n2 && (n2.type !== "block" || working.has(n2.id));
    e.active = systemWorks && ok1 && ok2;
  });

  const statusBox = document.getElementById("sim-status");
  statusBox.classList.remove("hidden", "pass", "fail");
  if (systemWorks) {
    statusBox.classList.add("pass");
    statusBox.textContent = "SİSTEM ÇALIŞIYOR: Girişten çıkışa aktif yol var.";
  } else {
    statusBox.classList.add("fail");
    statusBox.textContent = "SİSTEM ÇÖKTÜ: Giriş ile çıkış arasında bağlantı koptu.";
  }

  render();
}

function clearSimulationVisuals() {
  nodes.forEach(n => delete n.simState);
  edges.forEach(e => delete e.active);
  document.getElementById("sim-status").classList.add("hidden");
}

// Defterindeki T-Bağlantılı Klasik Köprü Şablonu
function loadClassicBridgeTemplate() {
  initTerminals();
  const b1 = addBlock(170, 100, 0.9, "1");
  const b2 = addBlock(170, 330, 0.9, "2");
  const jTop = addJunction(370, 119, "N1");
  const jBot = addJunction(370, 349, "N2");
  const b5 = addBlock(328, 215, 0.9, "5 (Köprü)");
  const b3 = addBlock(480, 100, 0.9, "3");
  const b4 = addBlock(480, 330, 0.9, "4");

  addEdge("START", "right", b1, "left", false);
  addEdge("START", "right", b2, "left", false);

  // Üst hat (1 -> N1 -> 3)
  addEdge(b1, "right", jTop, "center", false);
  addEdge(jTop, "center", b3, "left", false);

  // Alt hat (2 -> N2 -> 4)
  addEdge(b2, "right", jBot, "center", false);
  addEdge(jBot, "center", b4, "left", false);

  // Düğüm üzerinden köprü bağlantısı (N1 <-> 5 <-> N2)
  addEdge(jTop, "center", b5, "top", false);
  addEdge(b5, "bottom", jBot, "center", false);

  addEdge(b3, "right", "END", "left", false);
  addEdge(b4, "right", "END", "left", false);

  render();
  calculateExactReliability();
}

function loadDoubleBridgeTemplate() {
  initTerminals();
  nodes.find(n => n.id === "END").x = 770;

  const b1 = addBlock(145, 95, 0.9, "1");
  const b2 = addBlock(145, 335, 0.9, "2");
  const j1T = addJunction(300, 114, "N1");
  const j1B = addJunction(300, 354, "N2");
  const k1 = addBlock(258, 215, 0.9, "Köprü 1");

  const b3 = addBlock(375, 95, 0.9, "3");
  const b4 = addBlock(375, 335, 0.9, "4");
  const j2T = addJunction(530, 114, "N3");
  const j2B = addJunction(530, 354, "N4");
  const k2 = addBlock(488, 215, 0.9, "Köprü 2");

  const b5 = addBlock(605, 95, 0.9, "5");
  const b6 = addBlock(605, 335, 0.9, "6");

  addEdge("START", "right", b1, "left", false);
  addEdge("START", "right", b2, "left", false);

  addEdge(b1, "right", j1T, "center", false);
  addEdge(j1T, "center", b3, "left", false);
  addEdge(b2, "right", j1B, "center", false);
  addEdge(j1B, "center", b4, "left", false);
  addEdge(j1T, "center", k1, "top", false);
  addEdge(k1, "bottom", j1B, "center", false);

  addEdge(b3, "right", j2T, "center", false);
  addEdge(j2T, "center", b5, "left", false);
  addEdge(b4, "right", j2B, "center", false);
  addEdge(j2B, "center", b6, "left", false);
  addEdge(j2T, "center", k2, "top", false);
  addEdge(k2, "bottom", j2B, "center", false);

  addEdge(b5, "right", "END", "left", false);
  addEdge(b6, "right", "END", "left", false);

  render();
  calculateExactReliability();
}

// Buton Olayları
document.getElementById("btn-add-block").addEventListener("click", () => addBlock());
document.getElementById("btn-add-junction").addEventListener("click", () => addJunction());

const dirBtn = document.getElementById("btn-dir-mode");
dirBtn.addEventListener("click", () => {
  isDirectedMode = !isDirectedMode;
  dirBtn.textContent = isDirectedMode ? "Bağlantı: Tek Yönlü Ok →" : "Bağlantı: Çift Yönlü";
  dirBtn.classList.toggle("directed", isDirectedMode);
});

document.getElementById("btn-tpl-bridge").addEventListener("click", loadClassicBridgeTemplate);
document.getElementById("btn-tpl-double").addEventListener("click", loadDoubleBridgeTemplate);
document.getElementById("btn-clear").addEventListener("click", initTerminals);
document.getElementById("btn-calc").addEventListener("click", calculateExactReliability);
document.getElementById("btn-sim").addEventListener("click", runRandomFailureTest);

canvasContainer.addEventListener("click", e => {
  if (e.target === canvasContainer || e.target === nodesLayer) {
    selectedNodeId = null;
    pendingPort = null;
    render();
  }
});

loadClassicBridgeTemplate();
