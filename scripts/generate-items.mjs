import fs from "node:fs";
import path from "node:path";

const supply = 1000;
const seed = 0x44524147;
const metadataBaseUrl =
  "https://raw.githubusercontent.com/Holuwadamilare-gif/dragon-city-nft/main/assets/items/";
const packages = JSON.parse(fs.readFileSync("packages.json", "utf8"));
const traitDistributions = JSON.parse(fs.readFileSync("attributes.json", "utf8"));

function randomGenerator(initialSeed) {
  let state = initialSeed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const random = randomGenerator(seed);

function shuffle(values) {
  for (let index = values.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [values[index], values[swapIndex]] = [values[swapIndex], values[index]];
  }
  return values;
}

function expandDistribution(entries, label) {
  const count = entries.reduce((total, entry) => total + entry.count, 0);
  if (count !== supply) {
    throw new Error(`${label} counts total ${count}; expected ${supply}.`);
  }
  return entries.flatMap((entry) => Array(entry.count).fill(entry.value));
}

for (const packageEntry of packages) {
  if (!packageEntry.rarity || !packageEntry.name || !Number.isInteger(packageEntry.count)) {
    throw new Error("Every package must have a rarity, name, and integer count.");
  }
}
if (packages.reduce((total, entry) => total + entry.count, 0) !== supply) {
  throw new Error(`Package counts must total ${supply}.`);
}

const genesisPackage = packages.find((entry) => entry.rarity === "1/1 Genesis");
if (!genesisPackage || genesisPackage.count !== 1) {
  throw new Error('Exactly one "1/1 Genesis" package is required.');
}

const packageAssignments = shuffle(
  packages
    .filter((entry) => entry !== genesisPackage)
    .flatMap((entry) =>
      Array(entry.count).fill({ rarity: entry.rarity, packageName: entry.name }),
    ),
);
packageAssignments.push({
  rarity: genesisPackage.rarity,
  packageName: genesisPackage.name,
});

const traitAssignments = new Map(
  Object.entries(traitDistributions).map(([trait, entries]) => [
    trait,
    shuffle(expandDistribution(entries, trait)),
  ]),
);

const powerLevels = shuffle(Array.from({ length: 10_000 }, (_, index) => index + 1)).slice(
  0,
  supply,
);
const outputDirectory = "assets/items";
fs.mkdirSync(outputDirectory, { recursive: true });

for (let edition = 1; edition <= supply; edition += 1) {
  const packageAssignment = packageAssignments[edition - 1];
  const attributes = [
    { trait_type: "Edition", value: `${edition} of ${supply}` },
    { trait_type: "Rarity", value: packageAssignment.rarity },
    { trait_type: "Package", value: packageAssignment.packageName },
    ...[...traitAssignments.entries()].map(([trait, values]) => ({
      trait_type: trait,
      value: values[edition - 1],
    })),
    { trait_type: "Power Level", value: powerLevels[edition - 1] },
    { trait_type: "Generation", value: "Genesis" },
  ];

  const metadata = {
    name: `Dragon City #${edition}`,
    description: "A fantasy dragon city collectible.",
    image: `${metadataBaseUrl}${edition}.png`,
    external_url: "https://t.me/tinabil20",
    attributes,
  };
  fs.writeFileSync(
    path.join(outputDirectory, `${edition}.json`),
    `${JSON.stringify(metadata, null, 2)}\n`,
  );
}

console.log(`Generated ${supply} Dragon City item metadata files.`);
