import fs from "node:fs";

const collection = JSON.parse(fs.readFileSync("collection.json", "utf8"));
const config = JSON.parse(fs.readFileSync("config.json", "utf8"));

const errors = [];

if (collection.name !== "Dragon City") errors.push("Collection name must be Dragon City");
if (collection.item_count !== 1000) errors.push("Collection supply must be 1000");
if (collection.seller_fee_basis_points !== 500) errors.push("Royalty must be 500 basis points");
if (config.network !== "testnet") errors.push("Network must be testnet");
if (config.mintPriceNano !== "100000000") errors.push("Mint price must be 0.1 TON");

const itemFiles = fs.readdirSync("assets/items").filter((file) => file.endsWith(".json"));
if (itemFiles.length === 0) errors.push("At least one item metadata file is required");

for (const file of itemFiles) {
  const item = JSON.parse(fs.readFileSync(`assets/items/${file}`, "utf8"));
  if (!item.name || !item.description || item.image === undefined) {
    errors.push(`${file}: missing name, description, or image`);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log(`Validated ${itemFiles.length} item metadata file(s) for Dragon City.`);
