const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Authorization Governed Vault", function () {
  let AuthorizationManager, authManager;
  let SecureVault, vault;
  let owner, user, recipient, signer;
  let chainId;

  beforeEach(async function () {
    [owner, user, recipient, signer] = await ethers.getSigners();
    const network = await ethers.provider.getNetwork();
    chainId = network.chainId;

    // Deploy AuthorizationManager with signer address
    const AuthManagerFactory = await ethers.getContractFactory("AuthorizationManager");
    authManager = await AuthManagerFactory.deploy(signer.address);
    await authManager.deployed();

    // Deploy SecureVault with AuthorizationManager address
    const VaultFactory = await ethers.getContractFactory("SecureVault");
    vault = await VaultFactory.deploy(authManager.address);
    await vault.deployed();
  });

  it("Should accept deposits", async function () {
    const amount = ethers.utils.parseEther("1.0");
    await owner.sendTransaction({
      to: vault.address,
      value: amount,
    });
    expect(await ethers.provider.getBalance(vault.address)).to.equal(amount);
  });

  it("Should execute authorized withdrawal", async function () {
    const amount = ethers.utils.parseEther("1.0");
    await owner.sendTransaction({
      to: vault.address,
      value: amount,
    });

    const nonce = ethers.utils.randomBytes(32);
    const message = ethers.utils.solidityPack(
      ["address", "address", "uint256", "uint256", "bytes32"],
      [vault.address, recipient.address, amount, chainId, nonce]
    );
    const messageHash = ethers.utils.keccak256(message);
    const signature = await signer.signMessage(ethers.utils.arrayify(messageHash));

    await expect(
      vault.connect(user).withdraw(recipient.address, amount, nonce, signature)
    )
      .to.emit(vault, "Withdrawal")
      .withArgs(recipient.address, amount);

    expect(await ethers.provider.getBalance(vault.address)).to.equal(0);
  });

  it("Should prevent replay attacks", async function () {
    const amount = ethers.utils.parseEther("1.0");
    await owner.sendTransaction({
      to: vault.address,
      value: amount,
    });

    const nonce = ethers.utils.randomBytes(32);
    const message = ethers.utils.solidityPack(
      ["address", "address", "uint256", "uint256", "bytes32"],
      [vault.address, recipient.address, amount, chainId, nonce]
    );
    const messageHash = ethers.utils.keccak256(message);
    const signature = await signer.signMessage(ethers.utils.arrayify(messageHash));

    // First withdrawal works
    await vault.connect(user).withdraw(recipient.address, amount, nonce, signature);

    // Replay attempt fails
    await expect(
      vault.connect(user).withdraw(recipient.address, amount, nonce, signature)
    ).to.be.revertedWith("Authorization already used");
  });

  it("Should fail on invalid signature", async function () {
    const amount = ethers.utils.parseEther("1.0");
    await owner.sendTransaction({
      to: vault.address,
      value: amount,
    });

    const nonce = ethers.utils.randomBytes(32);
    // Sign with wrong signer (user instead of signer)
    const message = ethers.utils.solidityPack(
      ["address", "address", "uint256", "uint256", "bytes32"],
      [vault.address, recipient.address, amount, chainId, nonce]
    );
    const messageHash = ethers.utils.keccak256(message);
    const signature = await user.signMessage(ethers.utils.arrayify(messageHash));

    await expect(
      vault.connect(user).withdraw(recipient.address, amount, nonce, signature)
    ).to.be.revertedWith("Invalid authorization signature");
  });
});
