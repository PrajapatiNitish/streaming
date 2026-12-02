import { randomUUID } from "node:crypto";

function createUsername(name, email, role) {
  const username = "@" + name.split(" ")[0] + randomUUID().slice(0, 4);

  return username;
}

export {createUsername};
