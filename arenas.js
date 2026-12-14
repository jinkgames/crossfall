// Saved games and room invites use the position in this list as the arena ID.
// Keep existing IDs stable when adding a new place.
// Grade selects a renderer profile (yard, interior, forest, night or coast).
export const arenas = [
  { name: 'Spillway', caption: 'Hydroelectric yard', grade: 0 },
  { name: 'Foundry', caption: 'West casting hall', grade: 1 },
  { name: 'Alder Mill', caption: 'Highland sawmill', grade: 2 },
  { name: 'Night Line', caption: 'Central station  /  Rain', grade: 3 },
  { name: 'Sunport', caption: 'South quay  /  Clear', grade: 4 },
  { name: 'Saffron', caption: 'Aqueduct market  /  Noon', grade: 4 },
  { name: 'Vesper', caption: 'Hilltop observatory  /  Dusk', grade: 3 },
  { name: 'Caldera', caption: 'Geothermal station  /  Steam', grade: 1 },
  { name: 'Orchard', caption: 'Freight conservatory  /  Spring', grade: 4 },
  { name: 'Annex', caption: 'Riverside offices  /  Snow', grade: 1 },
  { name: 'Rosewater', caption: 'Palace baths  /  Stained glass', grade: 1 },
]
export const slug = (arena) => arena.name.toLowerCase().replaceAll(' ', '-')
