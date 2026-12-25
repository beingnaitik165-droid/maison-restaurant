/**
 * Every photograph on the site, in one place.
 *
 * All are free for commercial use under the Unsplash License (https://unsplash.com/license).
 * To use the restaurant's own photography, put the file in /public/images and change `src`
 * to e.g. "/images/hero.jpg". Nothing else needs to change.
 */

export type Photo = {
  src: string;
  alt: string;
  /** Which part of the picture stays in frame when it is cropped. */
  position: string;
  credit: { name: string; url: string };
};

const unsplash = (id: string) => `https://images.unsplash.com/${id}?w=2880&q=90&fm=jpg&fit=max`;

export const photos = {
  hero: {
    src: unsplash("photo-1663530761401-15eefb544889"),
    alt: "A chef spoons hot jus over a plated meat course, steam rising against a black background",
    position: "50% 50%",
    credit: { name: "Urban Gyllström", url: "https://unsplash.com/photos/MaWMfm-HCqQ" },
  },
  room: {
    src: unsplash("photo-1602232037779-30b01ac3c457"),
    alt: "A softly lit dining room with wooden chairs and a long table set for dinner",
    position: "50% 62%",
    credit: { name: "Alessio Dandi", url: "https://unsplash.com/photos/LusjIyLfZ70" },
  },
  dessert: {
    src: unsplash("photo-1780181612148-20a394ff0dff"),
    alt: "A strawberry dessert with petals and a quenelle of ice cream on a dark stoneware plate",
    position: "50% 70%",
    credit: { name: "Sophie Lee-Tin-Yien", url: "https://unsplash.com/photos/e1yQbGc0RnQ" },
  },
  counter: {
    src: unsplash("photo-1557955776-857434f1c951"),
    alt: "A row of seats at a dark counter facing an open kitchen, under small pendant lights",
    position: "50% 50%",
    credit: { name: "Dinesh Ramaswamy", url: "https://unsplash.com/photos/p-sEkj6-hAM" },
  },
  privateTable: {
    src: unsplash("photo-1766832255363-c9f060ade8b0"),
    alt: "Tables in white linen in a walnut-panelled room lined with shelves",
    position: "50% 65%",
    credit: { name: "Tanja Tepavac", url: "https://unsplash.com/photos/jSH-7IjJVsQ" },
  },
  tasting: {
    src: unsplash("photo-1621494268492-d01b98eba7e4"),
    alt: "A chef finishing a small course by hand on a speckled plate",
    position: "50% 56%",
    credit: { name: "Duane Mendes", url: "https://unsplash.com/photos/-g5jWce3HUQ" },
  },
  chef: {
    src: unsplash("photo-1572715382241-f41ee117f1c4"),
    alt: "A chef in a dark apron seasoning a finished plate by hand",
    position: "50% 60%",
    credit: { name: "Jason Leung", url: "https://unsplash.com/photos/AnDsxz0jguo" },
  },
  evening: {
    src: unsplash("photo-1552960226-639240203497"),
    alt: "A dark dining room at night, its tables lit by amber lamps",
    position: "50% 50%",
    credit: { name: "Takahiro Taguchi", url: "https://unsplash.com/photos/8l_RuuZrOyY" },
  },
  beef: {
    src: unsplash("photo-1731570226547-d3f31b1b6c72"),
    alt: "Rare beef with leaves on a blue plate while sauce is spooned over at the table",
    position: "50% 62%",
    credit: { name: "Martin Baron", url: "https://unsplash.com/photos/7Il-XZ2j4SU" },
  },
  salmon: {
    src: unsplash("photo-1467003909585-2f8a72700288"),
    alt: "Crisp salmon on wilted greens in a dark sauce, with wine glasses behind",
    position: "50% 70%",
    credit: { name: "Casey Lee", url: "https://unsplash.com/photos/awj7sRviVXo" },
  },
  terrine: {
    src: unsplash("photo-1552166539-2ec8888dd801"),
    alt: "A layered vegetable terrine with herbs in a deep black bowl",
    position: "48% 50%",
    credit: { name: "Louis Hansel", url: "https://unsplash.com/photos/in24HLtOqyI" },
  },
  mackerel: {
    src: unsplash("photo-1600663791817-d74f5196ba29"),
    alt: "Dark sauce poured from a spoon over fish with tomatoes and basil",
    position: "50% 60%",
    credit: { name: "Carla Martinesi", url: "https://unsplash.com/photos/ZW9CSUdANqw" },
  },
  winePour: {
    src: unsplash("photo-1553361371-9b22f78e8b1d"),
    alt: "Red wine being poured into a glass on a wooden table beside rosemary",
    position: "50% 60%",
    credit: { name: "Lefteris Kallergis", url: "https://unsplash.com/photos/etWlaoFnTl4" },
  },
  fire: {
    src: unsplash("photo-1556940211-ea1d97e04458"),
    alt: "Tall flames rising from a pan on a professional stove",
    position: "42% 60%",
    credit: { name: "Zahir Namane", url: "https://unsplash.com/photos/YTsEZrHqDq0" },
  },
  knife: {
    src: unsplash("photo-1760445529057-2d9c60969d55"),
    alt: "Hands slicing a red onion with a chef's knife",
    position: "50% 45%",
    credit: { name: "Ahmet Koç", url: "https://unsplash.com/photos/NzRZ0vzvgJs" },
  },
  pass: {
    src: unsplash("photo-1651948512032-8b4d4b37fe74"),
    alt: "A row of black plates being finished by hand",
    position: "50% 55%",
    credit: { name: "Julie Sd", url: "https://unsplash.com/photos/Km5Y_giUYSc" },
  },
  lamp: {
    src: unsplash("photo-1773067752070-e1d3923caf71"),
    alt: "A copper heat lamp over a stack of plates",
    position: "45% 45%",
    credit: { name: "Alexandr Popadin", url: "https://unsplash.com/photos/Nrh0jTejTII" },
  },
  cheesecake: {
    src: unsplash("photo-1583353437359-26fc97204aea"),
    alt: "Poppy seed cake with berry sauce on a dark plate",
    position: "70% 55%",
    credit: { name: "Klara Kulikova", url: "https://unsplash.com/photos/I2t7NJNJHgs" },
  },
  redGlass: {
    src: unsplash("photo-1602800268804-4a850d622360"),
    alt: "Wine falling into a glass against deep red",
    position: "50% 40%",
    credit: { name: "Danilo Alves", url: "https://unsplash.com/photos/61uIRmrnT4k" },
  },
  candles: {
    src: unsplash("photo-1756925974940-fbf149fa0fd2"),
    alt: "Candles and wine glasses on a dark table",
    position: "60% 60%",
    credit: { name: "Raúl Mermans García", url: "https://unsplash.com/photos/3J689M7eWAc" },
  },
  bread: {
    src: unsplash("photo-1789152952866-6104d8837566"),
    alt: "Dark bread in a wooden bowl with small dishes of spices",
    position: "45% 50%",
    credit: { name: "Volodymyr Lymariev", url: "https://unsplash.com/photos/V32ETRuvdXE" },
  },
  bar: {
    src: unsplash("photo-1617538031312-0d54d0258822"),
    alt: "A glass glowing in amber light on a bar",
    position: "50% 45%",
    credit: { name: "Cherry Laithang", url: "https://unsplash.com/photos/EyUrlifbgv4" },
  },
  wineTable: {
    src: unsplash("photo-1707313835513-6f44e631ffc0"),
    alt: "White and red wine poured at a table laid for dinner",
    position: "50% 45%",
    credit: { name: "Sander Traa", url: "https://unsplash.com/photos/5snn6txRME0" },
  },
  caviar: {
    src: unsplash("photo-1786384243930-6fc62efd5657"),
    alt: "A small golden course topped with caviar in a wide stone bowl",
    position: "45% 55%",
    credit: { name: "Meg von Haartman", url: "https://unsplash.com/photos/xhDbVRaNZ-w" },
  },
  linen: {
    src: unsplash("photo-1751011983324-fe9d30fe9efd"),
    alt: "A bentwood chair at a table laid with white linen and glasses",
    position: "60% 45%",
    credit: { name: "Julie Mallet", url: "https://unsplash.com/photos/qKfSyHj1Y20" },
  },
} satisfies Record<string, Photo>;
