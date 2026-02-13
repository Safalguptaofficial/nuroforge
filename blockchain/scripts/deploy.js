import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
    console.log("Deploying contracts to local Hardhat node...\n");

    // Connect to local Hardhat node
    const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");

    // Hardhat account #0 (default deployer)
    const privateKey = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
    const deployer = new ethers.Wallet(privateKey, provider);

    console.log(`Deployer: ${deployer.address}`);
    const balance = await provider.getBalance(deployer.address);
    console.log(`Balance:  ${ethers.formatEther(balance)} ETH`);

    const nonce = await provider.getTransactionCount(deployer.address);
    console.log(`Nonce:    ${nonce}\n`);

    // Read compiled artifacts
    const artifactsDir = path.join(__dirname, "..", "artifacts", "contracts");

    // Deploy CropSupplyChain
    const cropArtifact = JSON.parse(
        fs.readFileSync(
            path.join(artifactsDir, "CropSupplyChain.sol", "CropSupplyChain.json"),
            "utf8"
        )
    );
    const CropFactory = new ethers.ContractFactory(cropArtifact.abi, cropArtifact.bytecode, deployer);
    const cropContract = await CropFactory.deploy({ nonce: nonce });
    await cropContract.waitForDeployment();
    const cropAddr = await cropContract.getAddress();
    console.log(`✅ CropSupplyChain deployed to: ${cropAddr}`);

    // Deploy Certification (nonce + 1)
    const certArtifact = JSON.parse(
        fs.readFileSync(
            path.join(artifactsDir, "Certification.sol", "Certification.json"),
            "utf8"
        )
    );
    const CertFactory = new ethers.ContractFactory(certArtifact.abi, certArtifact.bytecode, deployer);
    const certContract = await CertFactory.deploy({ nonce: nonce + 1 });
    await certContract.waitForDeployment();
    const certAddr = await certContract.getAddress();
    console.log(`✅ Certification deployed to:   ${certAddr}`);

    // Save addresses
    const addresses = {
        CropSupplyChain: cropAddr,
        Certification: certAddr,
        network: "localhost",
        deployer: deployer.address,
        deployedAt: new Date().toISOString(),
    };

    const outPath = path.join(__dirname, "..", "deployed_addresses.json");
    fs.writeFileSync(outPath, JSON.stringify(addresses, null, 2));
    console.log(`\n📄 Addresses saved to ${outPath}`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
