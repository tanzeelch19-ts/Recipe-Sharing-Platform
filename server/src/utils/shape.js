export function shapeRecipe(r) {
  const reviews = r.reviews ?? [];
  const sum = reviews.reduce((s, x) => s + x.rating, 0);

  return {
    id: String(r._id),
    title: r.title,
    description: r.description ?? "",
    author: r.authorName ?? "Anonymous",
    ownerId: r.owner ? String(r.owner) : null,
    image: r.image ?? null,
    category: r.category,
    cuisine: r.cuisine,
    difficulty: r.difficulty,
    prepTime: r.prepTime ?? 0,
    cookTime: r.cookTime ?? 0,
    servings: r.servings ?? 2,
    dietary: r.dietary ?? [],
    status: r.status,
    parentId: r.parent ? String(r.parent) : null,
    ingredients: (r.ingredients ?? []).map((i) => ({ name: i.name, quantity: i.quantity, unit: i.unit })),
    steps: r.steps ?? [],
    savedBy: (r.savedBy ?? []).map(String),
    reviews: reviews.map((x) => ({
      id: String(x._id),
      userId: String(x.user),
      userName: x.userName,
      rating: x.rating,
      text: x.text ?? "",
      createdAt: x.createdAt,
    })),
    rating: {
      avg: reviews.length ? Math.round((sum / reviews.length) * 10) / 10 : 0,
      count: reviews.length,
    },
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

export function publicUser(u) {
  return {
    id: String(u._id),
    name: u.name,
    email: u.email,
    role: u.role,
    bio: u.bio ?? "",
    blocked: Boolean(u.blocked),
    joinedAt: u.createdAt,
  };
}
