import { mkdirSync, writeFileSync } from 'node:fs';
import { compile } from '@ton/blueprint';

async function build() {
  mkdirSync('build', { recursive: true });

  for (const name of ['NftItem', 'NftCollection']) {
    const code = await compile(name);
    writeFileSync(
      `build/${name}.compiled.json`,
      JSON.stringify(
        {
          hash: code.hash().toString('hex'),
          hashBase64: code.hash().toString('base64'),
          hex: code.toBoc().toString('hex'),
        },
        null,
        2,
      ) + '\n',
    );
    console.log(`Compiled ${name}: ${code.hash().toString('hex')}`);
  }
}

build().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
