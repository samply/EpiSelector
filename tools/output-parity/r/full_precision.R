# Serves plumber.R unchanged, except that jsonlite writes 17 significant digits instead of rounding to 4 decimals.
local({
  original <- jsonlite::toJSON
  utils::assignInNamespace("toJSON", function(x, ..., digits = I(17)) original(x, ..., digits = digits), ns = "jsonlite")
})
source("start_api.R")
