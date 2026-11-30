import * as Discord from "discord.js";
import * as Dotenv from "dotenv";
import CONFIG from "./config.js";

Dotenv.config();
  // allows access to the secret file with secrets like the login token

const client = new Discord.Client({ intents: [
  Discord.GatewayIntentBits.Guilds,
  Discord.GatewayIntentBits.GuildMessages,
]});

await client.login(process.env.TOKEN);

for (const entry of Object.entries(CONFIG)) {
  start(entry);
}

async function start([channelId, config]) {
  let channel;
  try {
    channel = await client.channels.fetch(channelId);
  } catch {
    print(`Can't access channel at "${channelId}"`);
    return;
  }
  const guild = channel.guild;
  const admins = new Set(config.admins);

  client.on("interactionCreate", async i => {
    if (i.guildId !== guild.id) return;
    
    await i.deferReply({ flags:
      i.channelId === channelId ? Discord.MessageFlags.Ephemeral : 0
    });

    // prevent non-admins from using commands
    if (!admins.has(i.user.id)) {
      await i.editReply("go eat a poop bro who do you think you are");
      return;
    }

    switch (i.commandName) {
      case "open-channel":
        await openChannel(
          i.options.getBoolean("deletemessages") ?? true
        );
        await i.editReply(`opened ${channel}`);
        break;
      case "close-channel":
        await closeChannel(
          i.options.getBoolean("reopenlater") ?? true
        );
        await i.editReply(`closed ${channel}`);
        break;
    }
  });

  let finalFunction = (m) => onMessage(m);
  let timeout;

  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    timeStyle: "short"
  });

  while (true) {
    let messages;
    
    try {
      messages = await channel.awaitMessages({
        dispose: true,
        max: 1,
        time: 1000 * 60 * 60 * 12,
        errors: [ "time" ]
      });
    } catch (error) {
      print(`caught awaitMessages error: [${
        Discord.DiscordjsErrorCodes[error.code]
      }] ${error.message}`);
      continue;
    }
    
    if (!messages.size) continue;
    
    finalFunction(messages.at(0));
  }

  async function onMessage(msg) {
    print(`  ${msg.author} sent ${msg.content
      ? `"${msg.content}"`
      : "the one message"}`);
    closeChannel(true);
    const member = await guild.members.fetch(msg.author.id);
    try {
      await member.roles.add(config.role);
    } catch (error) {
      print(`Couldn't assign role "${config.role}" to member "${msg.author.id}"`);
    }
  }
  function cancelDelay() {
    if (timeout) clearTimeout(timeout);
    timeout = null;
  }

  async function openChannel(deleteMessages) {
    cancelDelay();

    if (deleteMessages) {
      await channel.bulkDelete(25, true).catch(console.error)
    }
    await setPermissions(null);
    print("+ opened channel");
  }

  async function closeChannel(reopenLater = false) {
    cancelDelay();
    await setPermissions(false);
    print("- closed channel");
    if (reopenLater) {
      const tf = config.timeFrame;
      const time = tf.min + (Math.random() * (tf.max - tf.min));
      timeout = setTimeout(() => openChannel(true), time);
      print("  opens at " + dtf.format(Date.now() + time));
    }
  }

  async function setPermissions(state) {
    await channel.permissionOverwrites.edit(channel.guild.roles.everyone, {
      SendMessages: state
    });
  }
  
  function print(message) {
    const color = 13;
    console.log(`\x1b[${color}m[${guild.name}] \x1b[0m${message}`);
  }
}
