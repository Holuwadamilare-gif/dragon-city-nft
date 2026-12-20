import fs from "node:fs";
import path from "node:path";

const collection = JSON.parse(fs.readFileSync("collection.json", "utf8"));
const config = JSON.parse(fs.readFileSync("config.json", "utf8"));
const packages = JSON.parse(fs.readFileSync("packages.json", "utf8"));
const traitDistributions = JSON.parse(fs.readFileSync("attributes.json", "utf8"));
const errors = [];
const itemDirectory = "assets/items";
const metadataBaseUrl = config.itemMetadataBaseUrl;
const supply = config.supply;

if (collection.name !== "Dragon City") errors.push("Collection name must be Dragon City");
if (collection.item_count !== supply) errors.push("Collection item_count must match configured supply");
if (collection.seller_fee_basis_points !== config.royaltyBasisPoints) {
  errors.push("Collection royalty must match configured royalty basis points");
}
if (config.network !== "testnet") errors.push("Network must be testnet");
if (config.mintPriceNano !== "100000000") errors.push("Mint price must be 0.1 TON");
if (packages.reduce((total, entry) => total + entry.count, 0) !== supply) {
  errors.push(`Package counts must total ${supply}`);
}
if (collection.image !== `${metadataBaseUrl}1.png`) {
  errors.push("Collection image must point to the first item's public image URL");
}
if (!/^https:\/\//.test(metadataBaseUrl) || !metadataBaseUrl.endsWith("/")) {
  errors.push("Item metadata base URL must be a public HTTPS URL ending in /");
}

const packageCounts = new Map(packages.map((entry) => [entry.name, entry.count]));
const rarityCounts = new Map(packages.map((entry) => [entry.rarity, entry.count]));
const observedCounts = new Map();
const addCount = (trait, value) => {
  const key = `${trait}\0${value}`;
  observedCounts.set(key, (observedCounts.get(key) ?? 0) + 1);
};

const expectedJsonFiles = new Set(
  Array.from({ length: supply }, (_, index) => `${index + 1}.json`),
);
const actualJsonFiles = fs.readdirSync(itemDirectory).filter((file) => file.endsWith(".json"));
for (const file of expectedJsonFiles) {
  if (!actualJsonFiles.includes(file)) errors.push(`Missing ${path.join(itemDirectory, file)}`);
}
for (const file of actualJsonFiles) {
  if (!expectedJsonFiles.has(file)) errors.push(`Unexpected item metadata file: ${path.join(itemDirectory, file)}`);
}

const missingImages = [];
const invalidPowerLevels = [];
for (let edition = 1; edition <= supply; edition += 1) {
  const filename = `${edition}.json`;
  const metadataPath = path.join(itemDirectory, filename);
  if (!fs.existsSync(metadataPath)) continue;

  let item;
  try {
    item = JSON.parse(fs.readFileSync(metadataPath, "utf8"));
  } catch (error) {
    errors.push(`${metadataPath}: invalid JSON (${error.message})`);
    continue;
  }

  const expectedImageUrl = `${metadataBaseUrl}${edition}.png`;
  if (item.image !== expectedImageUrl) {
    errors.push(`${metadataPath}: image must be ${expectedImageUrl}`);
  }
  if (!fs.existsSync(path.join(itemDirectory, `${edition}.png`))) {
    missingImages.push(`${edition}.png`);
  }
  if (!item.name || !item.description || !Array.isArray(item.attributes)) {
    errors.push(`${metadataPath}: missing name, description, or attributes`);
    continue;
  }

  const attributes = new Map(item.attributes.map(({ trait_type, value }) => [trait_type, value]));
  if (item.name !== `Dragon City #${edition}`) {
    errors.push(`${metadataPath}: name does not match edition`);
  }
  if (attributes.get("Edition") !== `${edition} of ${supply}`) {
    errors.push(`${metadataPath}: Edition attribute does not match edition`);
  }
  for (const [trait, value] of attributes) addCount(trait, value);

  const powerLevel = attributes.get("Power Level");
  if (!Number.isInteger(powerLevel) || powerLevel < 1 || powerLevel > 10_000) {
    invalidPowerLevels.push(filename);
  }
}

for (const [value, expectedCount] of packageCounts) {
  const actualCount = observedCounts.get(`Package\0${value}`) ?? 0;
  if (actualCount !== expectedCount) {
    errors.push(`Package ${value}: expected ${expectedCount}, found ${actualCount}`);
  }
}
for (const [value, expectedCount] of rarityCounts) {
  const actualCount = observedCounts.get(`Rarity\0${value}`) ?? 0;
  if (actualCount !== expectedCount) {
    errors.push(`Rarity ${value}: expected ${expectedCount}, found ${actualCount}`);
  }
}
for (const [trait, entries] of Object.entries(traitDistributions)) {
  for (const { value, count } of entries) {
    const actualCount = observedCounts.get(`${trait}\0${value}`) ?? 0;
    if (actualCount !== count) errors.push(`${trait} / ${value}: expected ${count}, found ${actualCount}`);
  }
}
const generationCount = observedCounts.get("Generation\0Genesis") ?? 0;
if (generationCount !== supply) errors.push(`Generation Genesis: expected ${supply}, found ${generationCount}`);

if (missingImages.length) {
  errors.push(
    `Missing ${missingImages.length} item artwork PNG(s); first missing files: ${missingImages.slice(0, 10).join(", ")}`,
  );
}
if (invalidPowerLevels.length) {
  errors.push(
    `Invalid Power Level on ${invalidPowerLevels.length} item(s); first affected files: ${invalidPowerLevels.slice(0, 10).join(", ")}`,
  );
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log(`Validated ${supply} Dragon City item metadata files and artwork.`);
