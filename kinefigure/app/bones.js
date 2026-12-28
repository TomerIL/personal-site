/* Where bone shapes come from. The bones of the Rajagopal model are always there; those of other OpenSim models are fetched when a model asks for them.
   Two files can have the same name and hold different bones: l_pelvis.vtp of the older models is tilted against l_pelvis.vtp of the Rajagopal model.
   So a model that uses the older names gets the older set. */
export class Bones {
  constructor(own, index, get) {
    this.own = own;
    this.index = index;
    this.get = get;
    this.more = {};
    this.asked = {};
    this.where = {};
    for (const g in index.groups) for (const n of index.groups[g]) this.where[n] = g;
  }
  static names(text) {
    return [...new Set([...text.matchAll(/([^<>\/\\"\s]+)\.(vtp|stl|obj)\s*</gi)].map((m) => m[1].toLowerCase()))];
  }
  static older(names) {
    return names.some((n) => /^(pelvis|femur_[rl])$/.test(n));
  }
  pick(n, older) {
    const a = this.index.alias[n] || n;
    if (older && this.where[a]) return [this.where[a], a];
    if (this.own[n + ".vtp"]) return ["", n];
    if (this.own[a + ".vtp"]) return ["", a];
    if (this.where[a]) return [this.where[a], a];
    return null;
  }
  /* fetches what this model needs; true when everything could be loaded */
  async prepare(text) {
    const names = Bones.names(text),
      older = Bones.older(names),
      need = new Set(
        names
          .map((n) => this.pick(n, older))
          .filter((p) => p && p[0])
          .map((p) => p[0]),
      );
    const ok = await Promise.all(
      [...need].map(
        (g) =>
          (this.asked[g] =
            this.asked[g] ||
            this.get(g)
              .then((d) => {
                Object.assign(this.more, Object.fromEntries(Object.entries(d).map(([k, v]) => [g + "/" + k, v])));
                return true;
              })
              .catch(() => {
                delete this.asked[g];
                return false;
              })),
      ),
    );
    return ok.every(Boolean);
  }
  find(n, older) {
    const p = this.pick(n, older);
    return p ? (p[0] ? this.more[p[0] + "/" + p[1] + ".vtp"] : this.own[p[1] + ".vtp"]) : null;
  }
}
