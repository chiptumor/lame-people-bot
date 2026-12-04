const S = 1000;
const M = S * 60;
const H = M * 60;
const D = H * 24;

export default {
  // "1571060109356830751": // personal utility
  // "1571121130436300830": // bot testing
  "1148834009711911002": { // lame people club
    timeFrame: {
      min: D * 3,
      max: D * 7
    },
    role: "1118607589702381661",
    multiple: {
      chance: 1 / 30,
      max: 10
    },
    admins: [
      "820234173574938635", // rinderpest
      "1346147093584019467", // chiptumor
      "477330630477348865", // tameable
    ],
  },
};
