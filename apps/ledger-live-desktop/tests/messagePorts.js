const { MessageChannel } = require("node:worker_threads");

const openPorts = new Set();

class ClosableMessageChannel extends MessageChannel {
  constructor() {
    super();
    openPorts.add(this.port1);
    openPorts.add(this.port2);
  }
}

const closeOpenMessagePorts = () => {
  openPorts.forEach(port => port.close());
  openPorts.clear();
};

module.exports = { ClosableMessageChannel, closeOpenMessagePorts };
