// Edit here or export the vocabulary from design/naming.
window.PLEB_NAMING_WORDS = {
  "families": {
    "Yield": {"term":"Market", "mask":"Public"},
    "Mandate": {"term":"Administrative", "mask":"Voluntary"},
    "Mutual": {"term":"Shared", "mask":"Private"},
    "Exit": {"term":"Independent", "mask":"Collective"},
    "Inheritance": {"term":"Hereditary", "mask":"Common"},
    "Habitat": {"term":"Subsistence", "mask":"Commercial"}
  },
  "parts": {
    "eye": {"term":"Debt-Financed", "work":"Production"},
    "tender": {"term":"{family}", "work":"Speculation"},
    "clutch": {"term":"Deferred", "work":"Labour"},
    "cortex": {"term":"{family}", "work":"Price Control"},
    "governor": {"term":"{family}", "work":"Veto"},
    "shunt": {"term":"Compulsory", "work":"Transfer"},
    "membrane": {"term":"{family}", "work":"Risk"},
    "lung": {"term":"Interdependent", "work":"Growth"},
    "relay": {"term":"Collective", "work":"Redistribution"},
    "payroll": {"term":"Self-Financed", "work":"Production"},
    "valve": {"term":"{family}", "work":"Refusal"},
    "transit": {"term":"Discretionary", "work":"Reallocation"},
    "testament": {"term":"{family}", "work":"Accumulation"},
    "plate": {"term":"Asset", "work":"Preservation"},
    "vault": {"term":"Medical", "work":"Retention"},
    "furnace": {"term":"{family}", "work":"Production"},
    "bud": {"term":"Regenerative", "work":"Maintenance"},
    "metabolic": {"term":"Material", "work":"Recovery"}
  },
  "rules": {"limit":3, "include":"shown", "order":"uses"},
  "patterns": {
    "plain":"{term} {work}",
    "ghost":"{work}",
    "mask":"{mask} {work}",
    "glitch":"Repeated {term} {work}",
    "occult":"{first}–{second}",
    "two":"{first} with {second}",
    "more":"{first}, {second}",
    "last":"{first} and {second}"
  }
};
