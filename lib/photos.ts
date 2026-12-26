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
  facade: {
    src: unsplash("photo-1760878471556-cee0135d51a5"),
    alt: "The lit windows of a restaurant seen from the street at night",
    position: "50% 70%",
    credit: { name: "Ayumi Kubo", url: "https://unsplash.com/photos/lsIzsNFtt5Q" },
  },
  mainRoom: {
    src: unsplash("photo-1782834294806-d0431419f024"),
    alt: "A crystal chandelier over laid tables in a dark, patterned dining room",
    position: "50% 70%",
    credit: { name: "Doon", url: "https://unsplash.com/photos/unafIpc3xnc" },
  },
  mainTable: {
    src: unsplash("photo-1744776411221-c3b8132d6715"),
    alt: "A round marble table laid with dark plates, linen and wine glasses",
    position: "50% 75%",
    credit: { name: "Sara", url: "https://unsplash.com/photos/Le5FS9hMJvg" },
  },
  mainMood: {
    src: unsplash("photo-1769981674842-2f399777eead"),
    alt: "Gilded chandeliers glowing beside tall arched windows",
    position: "50% 30%",
    credit: { name: "Kamilla Isalieva", url: "https://unsplash.com/photos/xsWF1lQHIqc" },
  },
  windowRoom: {
    src: unsplash("photo-1767785445925-098583eeadea"),
    alt: "A small round table and lamp beside tall windows at night",
    position: "40% 60%",
    credit: { name: "Amin Zabardast", url: "https://unsplash.com/photos/UAMLs1jkhHY" },
  },
  windowTable: {
    src: unsplash("photo-1780816856254-9e880e6fdcda"),
    alt: "Cut-glass tumblers on a dark tablecloth by a curtained window",
    position: "50% 80%",
    credit: { name: "Margo Evardson", url: "https://unsplash.com/photos/eWNicqP36Vk" },
  },
  windowMood: {
    src: unsplash("photo-1679312061521-d7d619a8cfb7"),
    alt: "A linen-covered table for two beside a full-length window",
    position: "60% 70%",
    credit: { name: "Kristina Goncharova", url: "https://unsplash.com/photos/1XqKv4Mkmk4" },
  },
  romanticRoom: {
    src: unsplash("photo-1775340965364-64be29c25f1c"),
    alt: "A single candlelit table in a corner panelled with dark wood",
    position: "40% 65%",
    credit: { name: "Sara Abilova", url: "https://unsplash.com/photos/9jNYTFpa2gs" },
  },
  romanticTable: {
    src: unsplash("photo-1747007707254-62b65e20f7c5"),
    alt: "Two wine glasses, a red flower and a candle on a small table",
    position: "50% 70%",
    credit: { name: "Edu", url: "https://unsplash.com/photos/HfhKGuiIt5Y" },
  },
  familyRoom: {
    src: unsplash("photo-1669310095420-8cd109dba5cb"),
    alt: "A round table with a curved leather banquette and cane chairs",
    position: "50% 55%",
    credit: { name: "Max Griss", url: "https://unsplash.com/photos/wOvVc0zuynM" },
  },
  familyTable: {
    src: unsplash("photo-1509710398975-6454dcdf049f"),
    alt: "A long table laid with cocktails, glasses and name cards",
    position: "50% 65%",
    credit: { name: "Bady Abbas", url: "https://unsplash.com/photos/VIzX8S54qxU" },
  },
  familyMood: {
    src: unsplash("photo-1567074019680-942e115c6a1d"),
    alt: "A large round wooden table with a cushioned bench behind it",
    position: "50% 40%",
    credit: { name: "Jeff Siepman", url: "https://unsplash.com/photos/WeB2cDUYcTU" },
  },
  privateRoom: {
    src: unsplash("photo-1651842462486-0d07fb0d5077"),
    alt: "White-clothed tables under a chandelier in a tall stone room",
    position: "50% 60%",
    credit: { name: "Simon Humler", url: "https://unsplash.com/photos/tulxaYeHE80" },
  },
  privateTable10: {
    src: unsplash("photo-1606659894125-40824878b6ce"),
    alt: "A long wooden table lit by candles in a dark room",
    position: "50% 78%",
    credit: { name: "Toa Heftiba", url: "https://unsplash.com/photos/GszQGurX3x0" },
  },
  privateMood: {
    src: unsplash("photo-1484156818044-c040038b0719"),
    alt: "A row of glasses along a table laid for a private dinner",
    position: "60% 50%",
    credit: { name: "Nils Stahl", url: "https://unsplash.com/photos/BCkLxilDvJU" },
  },
  barRoom: {
    src: unsplash("photo-1657593091045-3927d4967afe"),
    alt: "A dark bar lined with lit shelves of bottles and books",
    position: "50% 50%",
    credit: { name: "Russell Ferrer", url: "https://unsplash.com/photos/FU4Egyl8o2k" },
  },
  barTable: {
    src: unsplash("photo-1597075687490-8f673c6c17f6"),
    alt: "A martini on a marble bar with bottles glowing behind it",
    position: "50% 55%",
    credit: { name: "Rick Barrett", url: "https://unsplash.com/photos/QjUY7auDzUQ" },
  },
  barMood: {
    src: unsplash("photo-1772311698901-fe3fa07141be"),
    alt: "Three cocktails reflected in a black tabletop",
    position: "50% 65%",
    credit: { name: "Mediha Ekici", url: "https://unsplash.com/photos/RQIq-yBMPAA" },
  },
} satisfies Record<string, Photo>;

/** Real materials used on the floor plan. Free under the same licence. */
export const textures = {
  /** Sergey Kotenev, https://unsplash.com/photos/qK1RXVvytAw */
  walnutFloor: unsplash("photo-1690983324075-11a43439505d"),
  /** Valeria Reverdo, https://unsplash.com/photos/dwy2meBFqW8 */
  blackMarble: unsplash("photo-1650804068570-7fb2e3dbf888"),
};
