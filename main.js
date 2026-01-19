const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;

const { Octokit } = require("@octokit/rest");

/*
const requiredAccounts = [
  { tokenKey: "GH_TOKEN_1", ownerKey: "GH_OWNER_1" },
  { tokenKey: "GH_TOKEN_2", ownerKey: "GH_OWNER_2" },
  { tokenKey: "GH_TOKEN_3", ownerKey: "GH_TOKEN_3" },
  { tokenKey: "GH_TOKEN_4", ownerKey: "GH_OWNER_4" }
];
*/

const requiredAccounts = [
  { tokenKey: "TOKEN1", ownerKey: "USR1" }
]

const accountDetails = requiredAccounts.map(({ tokenKey, ownerKey }, index) => {
  const token = process.env[tokenKey];
  const owner = process.env[ownerKey];

  if (!token || !owner) {
    throw new Error(`Missing environment variable: ${!token ? tokenKey : ownerKey}`);
  }

  return { token, owner };
});

const repo = "script";
const branch = "main";
const location = "Australia";

async function createCodespace(octokit, owner) {
  try {
    const response = await octokit.request("POST /repos/{owner}/{repo}/codespaces", {
      owner: "darkryptus",
      repo,
      ref: branch,
      location,
    });

    const cs = response.data;
    console.log(`${owner}: Codespace created!`);
    console.log("  Name:", cs.name);
    console.log("  State:", cs.state);
    console.log("  URL:", cs.web_url);
    return cs.name;
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    console.error(`${owner}: Failed to create codespace: ${msg}`);
    return null;
  }
}

async function manageCodespaces(octokit, owner, accountNumber) {
  try {
    const csNames = [];

    for (let i = 0; i < 2; i++) {
      const csName = await createCodespace(octokit, owner);
      if (csName) {
        csNames.push(csName);
        console.log(`Account ${accountNumber} (${owner}): Codespace ${i + 1} created: ${csName}`);

        setTimeout(() => {
          deleteCodespace(octokit, csName, accountNumber, owner);
        }, 55 * 60 * 1000);
      }
    }
  } catch (err) {
    console.error(`Account ${accountNumber} (${owner}): Error managing codespaces: ${err.message}`);
  }
}

async function deleteCodespace(octokit, codespaceName, accountNumber, owner) {
  try {
    await octokit.request("DELETE /user/codespaces/{codespace_name}", {
      codespace_name: codespaceName,
    });
    console.log(`Account ${accountNumber} (${owner}): Deleted codespace: ${codespaceName}`);
  } catch (error) {
    const msg = error.response?.data?.message || error.message;
    console.error(`Account ${accountNumber} (${owner}): Failed to delete codespace: ${msg}`);
  }
}

async function startAllAccountCodespaces() {
  await Promise.all(
    accountDetails.map(({ token, owner }, index) => {
      const octokit = new Octokit({ auth: token });
      return manageCodespaces(octokit, owner, index + 1);
    })
  );
}

// Run immediately
startAllAccountCodespaces();

// Repeat every 60 minutes
setInterval(startAllAccountCodespaces, 60 * 60 * 1000);

app.get("/", (req, res) => {
  res.send("Server running and managing 2 codespaces per account every 60 minutes.");
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
