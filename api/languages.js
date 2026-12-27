const languages = [
  {
    id: "lang-1",
    name: "Irula (Sample)",
    family: "Dravidian",
    region: "Nilgiris / Eastern Ghats (Approx.)",
    coords: { x: 42, y: 74 },
    history: "Oral traditions and folk songs passed across village elders.",
    culture: "Harvest songs, forest knowledge, and seasonal gatherings."
  },
  {
    id: "lang-2",
    name: "Kurumba (Sample)",
    family: "Dravidian",
    region: "Western Ghats Foothills (Approx.)",
    coords: { x: 31, y: 68 },
    history: "Regional dialects with distinct kinship terms and proverbs.",
    culture: "Craft traditions, beadwork stories, and community chants."
  }
];

export default function handler(_req, res) {
  res.status(200).json({ languages });
}