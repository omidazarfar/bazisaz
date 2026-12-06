// Cost of one breadth-first query (same loop as Game.findPath) over open grids of various sizes, in plain Node.
function bfs(cols, rows, blocked, start, end) {
  const from = new Int32Array(cols * rows).fill(-1); from[start] = start; const q = [start];
  for (let h = 0; h < q.length && from[end] === -1; h++) { const now = q[h], c = now % cols, r = (now - c) / cols;
    for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nc = c+dc, nr = r+dr; if (nc<0||nr<0||nc>=cols||nr>=rows) continue; const n = nr*cols+nc; if (from[n] !== -1 || blocked[n]) continue; from[n] = now; q.push(n); } }
  return from[end] !== -1;
}
for (const [W,H,cell] of [[2000,1400,210],[2000,1400,40],[2000,1400,20],[4000,4000,20],[4000,4000,40]]) {
  const cols = Math.ceil(W/cell), rows = Math.ceil(H/cell), b = new Uint8Array(cols*rows);
  for (let c = 0; c < cols - 2; c++) b[Math.floor(rows/2)*cols + c] = 1; // a wall with a gap at the far end: worst case
  const s = 0, e = (rows-1)*cols; for (let i=0;i<50;i++) bfs(cols,rows,b,s,e);
  const t = performance.now(); const N = 400; for (let i=0;i<N;i++) bfs(cols,rows,b,s,e);
  console.log(`${W}x${H} cell ${cell}: ${cols*rows} cells, ${((performance.now()-t)/N).toFixed(3)} ms/query`);
}
