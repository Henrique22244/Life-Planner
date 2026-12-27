/* Mercator num quadro de 1000 de largura. Igual à usada em scripts/preparar-dados.mjs. */
const K = 1000 / (2 * Math.PI)
export const projetar = (lat: number, lng: number): [x: number, y: number] =>
  [((lng + 180) / 360) * 1000, 500 - K * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))]
export const inverter = (x: number, y: number): { lat: number; lng: number } =>
  ({ lng: (x / 1000) * 360 - 180, lat: (Math.atan(Math.exp((500 - y) / K)) * 360) / Math.PI - 90 })
