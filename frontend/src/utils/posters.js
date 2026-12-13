const posterPaths = {
  concert: "/posters/music.jpg",
  comedy: "/posters/comedy.jpg",
  theatre: "/posters/theatre.jpg",
  sports: "/posters/sports.jpg",
  workshop: "/posters/workshop.jpg",
  festival: "/posters/festival.jpg",
  conference: "/posters/conference.jpg",
  other: "/posters/other.jpg",
};

export function posterPathForCategory(category) {
  return posterPaths[category] ?? posterPaths.other;
}
