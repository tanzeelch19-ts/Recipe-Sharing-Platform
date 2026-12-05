// Do recipes (parent aur fork) ke ingredients ka farq nikalta hai, GitHub diff ki tarah
export function diffIngredients(base, next) {
  const baseMap = new Map(base.ingredients.map((i) => [i.name, i]));
  const nextMap = new Map(next.ingredients.map((i) => [i.name, i]));

  const added = [];
  const removed = [];
  const changed = [];

  for (const [name, ing] of nextMap) {
    const old = baseMap.get(name);
    if (!old) {
      added.push(ing);
    } else if (Number(old.quantity) !== Number(ing.quantity) || old.unit !== ing.unit) {
      changed.push({ name, from: old, to: ing });
    }
  }

  for (const [name, ing] of baseMap) {
    if (!nextMap.has(name)) removed.push(ing);
  }

  const stepsChanged = JSON.stringify(base.steps) !== JSON.stringify(next.steps);

  return { added, removed, changed, stepsChanged };
}
