const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TrustChain", function () {
  let trustChain, owner, addr1;

  beforeEach(async function () {
    [owner, addr1] = await ethers.getSigners();
    const TC = await ethers.getContractFactory("TrustChain");
    trustChain = await TC.deploy();
  });

  it("Should deploy with correct owner", async function () {
    expect(await trustChain.owner()).to.equal(owner.address);
  });

  it("Should record a donation and emit event", async function () {
    const tx = await trustChain.recordDonation("donor1", "ngo1", 1000, Math.floor(Date.now()/1000));
    const receipt = await tx.wait();
    expect(receipt.status).to.equal(1);
    expect(await trustChain.getTotalDonations()).to.equal(1);
  });

  it("Should reject zero amount donations", async function () {
    await expect(trustChain.recordDonation("donor1", "ngo1", 0, Math.floor(Date.now()/1000)))
      .to.be.revertedWith("Amount must be positive");
  });

  it("Should register NGO and update total on donation", async function () {
    await trustChain.registerNGO("ngo1", "Help India Foundation");
    await trustChain.recordDonation("donor1", "ngo1", 5000, Math.floor(Date.now()/1000));
    expect(await trustChain.getNGOTotal("ngo1")).to.equal(5000);
  });
});
