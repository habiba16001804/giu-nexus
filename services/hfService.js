// [Ticket: Ahmed - Services] - HfInference singleton; import this, never re-instantiate
const { HfInference } = require('@huggingface/inference');
const hf = new HfInference(process.env.HF_TOKEN);
module.exports = hf;