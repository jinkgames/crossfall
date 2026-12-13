// The first three postmarks in each chapter are travel checkpoints.
// The fourth belongs to the recipient. A replay cannot erase a delivery.
export const stops = [
  { map: 9, title: 'Dear Me', place: 'Morrow Air Post' },
  { map: 8, title: 'A Pocketful of Spring', place: 'The glasshouse' },
  { map: 2, title: 'The Borrowed Bell', place: 'Alder woods' },
  { map: 4, title: 'A Light for Home', place: 'The south quay' },
  { map: 6, title: 'The Clock That Lied', place: 'Vesper Observatory' },
  { map: 3, title: 'One More Minute', place: 'Central Station' },
]
export const delivered = (player) => Math.floor(player.post / 4)
export const complete = (player) => delivered(player) === stops.length

export const fullPostbag = (player) => player.keepsakes === (1 << stops.length) - 1
export const hasGift = (player) => complete(player) && fullPostbag(player)
export const hatCount = (player) => 3 + delivered(player) + Number(hasGift(player))

export const wishes = ['', 'Fly with the geese', 'Grow a forest', 'Catch a falling star']

export function stamp(player, chapter, step) {
  const value = 4 * chapter + step
  if (value <= player.post) return false
  player.post = value
  return true
}
