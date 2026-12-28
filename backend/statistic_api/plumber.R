#
# This is a Plumber API. You can run the API by clicking
# the 'Run API' button above.
#
# Find out more about building APIs with Plumber here:
#
#    https://www.rplumber.io/
#
# for execution in Windows terminal use "C:\Your_Path_To_R\R\R_Version\bin\Rscript.exe" -e "library(plumber); r <- plumb('api.R'); r$run(port = 6341)"
#

library(plumber)
library(jsonlite)
library(stringr)

# Optional packages - load if available
tryCatch(library(MatchIt), error = function(e) cat("MatchIt not available\n"))
tryCatch(library(ggplot2), error = function(e) cat("ggplot2 not available\n"))
tryCatch(library(cobalt), error = function(e) cat("cobalt not available\n"))
tryCatch(library(lmtest), error = function(e) cat("lmtest not available\n"))
tryCatch(library(sandwich), error = function(e) cat("sandwich not available\n"))

DEFAULT_BALANCE_THRESHOLD <- 0.1

# ---------------------------------------------------------------------------
# Error signalling for the Django adapter: validation problems are 400s,
# unsatisfiable matching requests (execution failures) are 422s, and anything
# unexpected is a plain 500. Django classifies these into stable {code, params}
# responses and only ever logs the diagnostic text server-side, so these
# messages must describe the input problem without echoing dataset contents.
# ---------------------------------------------------------------------------

invalid_input <- function(message) {
  stop(structure(list(message = message), class = c("epi_invalid_input", "error", "condition")))
}

unsatisfiable <- function(message) {
  stop(structure(list(message = message), class = c("epi_unsatisfiable", "error", "condition")))
}

matching_endpoint <- function(handler) {
  tryCatch(
    list(status = 200L, body = handler()),
    epi_invalid_input = function(e) {
      list(status = 400L, body = jsonlite::toJSON(list(error = conditionMessage(e))))
    },
    epi_unsatisfiable = function(e) {
      list(status = 422L, body = jsonlite::toJSON(list(error = conditionMessage(e))))
    },
    error = function(e) {
      cat("Unexpected matching error:", conditionMessage(e), "\n")
      list(status = 500L, body = jsonlite::toJSON(list(error = "internal error")))
    }
  )
}

parse_balance_threshold <- function(value = DEFAULT_BALANCE_THRESHOLD) {
  threshold <- suppressWarnings(as.numeric(value))

  if (length(threshold) != 1 || !is.finite(threshold) || threshold <= 0) {
    invalid_input("balance_threshold must be a positive number")
  }

  threshold
}

parse_logical_param <- function(value, what, default = FALSE) {
  if (is.null(value) || length(value) == 0 || identical(trimws(value), "")) {
    return(default)
  }
  parsed <- tolower(trimws(value))
  if (parsed %in% c("true", "t", "1")) {
    return(TRUE)
  }
  if (parsed %in% c("false", "f", "0")) {
    return(FALSE)
  }
  invalid_input(paste0(what, " must be a boolean"))
}

parse_positive_integer <- function(value, what) {
  parsed <- suppressWarnings(as.integer(value))
  if (length(parsed) != 1 || is.na(parsed) || parsed < 1) {
    invalid_input(paste0(what, " must be a positive integer"))
  }
  parsed
}

# Caliper is optional (no caliper when absent); when present it must be one finite number.
parse_optional_scalar_number <- function(value, what) {
  if (is.null(value) || length(value) == 0 || identical(trimws(value), "")) {
    return(NULL)
  }
  parsed <- suppressWarnings(as.numeric(trimws(value)))
  if (length(parsed) != 1 || is.na(parsed) || !is.finite(parsed)) {
    invalid_input(paste0(what, " must be a number"))
  }
  parsed
}

parse_name_list <- function(value, what) {
  if (is.null(value) || identical(trimws(value), "")) {
    invalid_input(paste0(what, " is required (a JSON array of column names)"))
  }
  parsed <- tryCatch(
    jsonlite::fromJSON(value, simplifyVector = TRUE),
    error = function(e) invalid_input(paste0(what, " must be a JSON array of column names"))
  )
  if (!is.character(parsed) || length(parsed) == 0) {
    invalid_input(paste0(what, " must be a JSON array of column names"))
  }
  parsed <- trimws(parsed)
  if (any(parsed == "")) {
    invalid_input(paste0(what, " must not contain empty column names"))
  }
  parsed
}

# Per-variable matching tolerances: a JSON object mapping unique column names to numeric tolerances.
parse_matching_tolerances <- function(value) {
  if (is.null(value) || identical(trimws(value), "")) {
    return(NULL)
  }
  parsed <- tryCatch(
    jsonlite::fromJSON(value, simplifyVector = FALSE),
    error = function(e) invalid_input("matching_tolerances must be a JSON object mapping column names to numeric tolerances")
  )
  if (!is.list(parsed) || length(parsed) == 0 ||
      any(names(parsed) == "") || any(is.na(names(parsed))) ||
      anyDuplicated(names(parsed)) > 0L) {
    invalid_input("matching_tolerances must map unique, non-empty column names to numeric tolerances")
  }
  values <- suppressWarnings(as.numeric(unlist(parsed, use.names = FALSE)))
  if (length(values) != length(parsed) || any(is.na(values)) || any(!is.finite(values))) {
    invalid_input("matching_tolerances must map unique, non-empty column names to numeric tolerances")
  }
  stats::setNames(values, names(parsed))
}

# Derives the MatchIt call arguments from the domain fields. The distance metric
# (glm for propensity score, mahalanobis for variable matching) is derived here
# and is never sent or stored by the callers.
resolve_matchit_arguments <- function(group_indicator,
                                      matching_method,
                                      algorithm = "",
                                      covariates = "",
                                      matching_variables = "",
                                      replace = "",
                                      ratio,
                                      caliper = "",
                                      matching_tolerances = "") {
  if (is.null(group_indicator) || length(group_indicator) != 1 || trimws(group_indicator) == "") {
    invalid_input("group_indicator is required")
  }

  build_formula <- function(variable_names) {
    tryCatch(
      as.formula(paste(group_indicator, "~", paste(variable_names, collapse = "+"))),
      error = function(e) invalid_input("group_indicator and the variable names must form a valid model formula")
    )
  }

  if (identical(matching_method, "variable_matching")) {
    variables <- parse_name_list(matching_variables, "matching_variables")
    tolerances <- parse_matching_tolerances(matching_tolerances)
    if (!is.null(tolerances) && !all(names(tolerances) %in% variables)) {
      invalid_input("matching_tolerances must only name matching variables")
    }

    # Variables with a tolerance are matched within +- tolerance; the rest exactly.
    exact_vars <- setdiff(variables, names(tolerances))
    exact_form <- if (length(exact_vars) > 0) {
      as.formula(paste("~", paste(exact_vars, collapse = "+")))
    } else {
      NULL
    }

    form <- build_formula(variables)
    # MatchIt's exact mode is derived through the `exact` formula argument with the
    # default nearest-neighbour method on the mahalanobis distance (as before the
    # cutover); `method = "exact"` would ignore calipers and the exact formula.
    return(list(
      formula = form,
      matchit = list(
        distance = "mahalanobis",
        replace = parse_logical_param(replace, "replace"),
        ratio = parse_positive_integer(ratio, "ratio"),
        caliper = tolerances,
        std.caliper = FALSE,
        exact = exact_form
      )
    ))
  }

  if (identical(matching_method, "propensity_score")) {
    covariate_names <- parse_name_list(covariates, "covariates")
    form <- build_formula(covariate_names)

    if (identical(algorithm, "nearest")) {
      return(list(
        formula = form,
        matchit = list(
          method = "nearest",
          distance = "glm",
          replace = parse_logical_param(replace, "replace"),
          ratio = parse_positive_integer(ratio, "ratio"),
          caliper = parse_optional_scalar_number(caliper, "caliper"),
          # Tolerances of the propensity-score caliper are standardized (SD units).
          std.caliper = TRUE
        )
      ))
    }

    if (identical(algorithm, "optimal")) {
      # Optimal matching takes no caliper and no replacement argument (as before).
      return(list(
        formula = form,
        matchit = list(
          method = "optimal",
          distance = "glm",
          ratio = parse_positive_integer(ratio, "ratio")
        )
      ))
    }

    invalid_input("algorithm must be 'nearest' or 'optimal' for propensity_score matching")
  }

  invalid_input("matching_method must be 'propensity_score' or 'variable_matching'")
}

# Health check endpoint
#* @get /test
function() {
  list(status = "OK", message = "R backend is running", timestamp = Sys.time())
}


#* @apiTitle Plumber Example API
#* @apiDescription Plumber example description.
#* @apiVersion 0.0.9
#* @apiTag matching statistical matching operations
#* @apiTag "statistical information" operations to receive statistical information
#* @apiTag plotting plot operations


#* #* Log information about the incoming request
#* @filter logger
function(req){
  cat(as.character(Sys.time()), "-",
      req$REQUEST_METHOD, req$PATH_INFO, "-",
      req$HTTP_USER_AGENT, "@", req$REMOTE_ADDR, "\n")
  plumber::forward()
}

#* @filter cors
cors <- function(res) {
  res$setHeader("Access-Control-Allow-Origin", "*")
  plumber::forward()
}


#* Conduct statistical matching based on a given data set
#* @post /result_data
#* @param group_indicator Name of the target variable
#* @param matching_method propensity_score or variable_matching
#* @param algorithm nearest or optimal (propensity score only)
#* @param covariates Covariates (JSON array, propensity score)
#* @param matching_variables Matching variables (JSON array, variable matching)
#* @param replace With/without replacement
#* @param caliper Propensity-score caliper (optional scalar)
#* @param matching_tolerances Per-variable tolerances (JSON object, variable matching)
#* @param ratio Matching ratio
function(req, res,
         group_indicator,
         matching_method,
         algorithm = "",
         covariates = "",
         matching_variables = "",
         replace = "",
         ratio,
         caliper = "",
         matching_tolerances = "") {

  outcome <- matching_endpoint(function() {
    args <- resolve_matchit_arguments(
      group_indicator, matching_method, algorithm, covariates,
      matching_variables, replace, ratio, caliper, matching_tolerances
    )

    a <- tryCatch(
      do.call(matchit, c(list(formula = args$formula, data = data.frame(req$body)), args$matchit)),
      error = function(e) unsatisfiable(conditionMessage(e))
    )

    # Generate the result dataset
    result_dataset <- tryCatch(
      match.data(a,
                 data = data.frame(req$body),
                 group = "all",
                 distance = "propensity score",
                 weights = "Matching weight",
                 subclass = "MatchingID",
                 include.s.weights = TRUE,
                 drop.unmatched = FALSE),
      error = function(e) unsatisfiable(conditionMessage(e))
    )

    jsonlite::toJSON(result_dataset, rownames = FALSE)
  })

  res$status <- outcome$status
  res$body <- outcome$body
  res
}


covariate_balance <- function(matching, balance) {
  has_distance_row <- !is.null(matching$distance) &&
    nrow(balance) > 0 &&
    identical(rownames(balance)[1], "distance")

  if (has_distance_row) {
    return(balance[-1, , drop = FALSE])
  }

  balance
}

with_adjusted_balance <- function(matching, balance) {
  if (!all(is.na(balance[["M.0.Adj"]]))) {
    return(balance)
  }

  # cobalt leaves the Adj columns empty when all MatchIt weights are equal, i.e. the matched sample is the full sample.
  weights <- as.numeric(matching$weights)
  if (length(weights) == 0 || any(weights <= 0) || any(weights != weights[1])) {
    stop("balance table has no adjusted statistics although matching weights differ")
  }

  balance$M.0.Adj <- balance$M.0.Un
  balance$M.1.Adj <- balance$M.1.Un
  balance$Diff.Adj <- balance$Diff.Un
  balance$M.Threshold <- balance$M.Threshold.Un
  balance
}


#* Generate summary statistics for matched data
#* @tag "statistical information"
#* @param group_indicator Grouping variable (outcome)
#* @param matching_method propensity_score or variable_matching
#* @param algorithm nearest or optimal (propensity score only)
#* @param covariates Covariates (JSON array, propensity score)
#* @param matching_variables Matching variables (JSON array, variable matching)
#* @param replace With/without replacement
#* @param caliper Propensity-score caliper (optional scalar)
#* @param matching_tolerances Per-variable tolerances (JSON object, variable matching)
#* @param ratio Matching ratio
#* @param balance_threshold Maximum absolute mean difference considered balanced
#* @post /summary
function(req, res,
         group_indicator,
         matching_method,
         algorithm = "",
         covariates = "",
         matching_variables = "",
         replace = "",
         ratio,
         caliper = "",
         matching_tolerances = "",
         balance_threshold = DEFAULT_BALANCE_THRESHOLD) {

  outcome <- matching_endpoint(function() {
    body <- req$body
    threshold <- parse_balance_threshold(balance_threshold)

    args <- resolve_matchit_arguments(
      group_indicator, matching_method, algorithm, covariates,
      matching_variables, replace, ratio, caliper, matching_tolerances
    )

    a <- tryCatch(
      do.call(matchit, c(list(formula = args$formula, data = data.frame(body)), args$matchit)),
      error = function(e) unsatisfiable(conditionMessage(e))
    )

    # Generate the matched dataset
    result_dataset <- tryCatch(
      match.data(a,
                 data = data.frame(body),
                 group = "all",
                 distance = "propensity score",
                 weights = "Matching weight",
                 subclass = "MatchingID",
                 include.s.weights = TRUE,
                 drop.unmatched = TRUE),
      error = function(e) unsatisfiable(conditionMessage(e))
    )

    # 3. Case/control counts from MatchIt's normalized treatment indicator.
    # MatchIt uses 0 for controls and 1 for treated cases regardless of the
    # original group-indicator labels.
    treatment_indicator <- as.integer(a$treat)
    matching_weights <- as.numeric(a$weights)

    prematch_cases <- sum(treatment_indicator == 1L)
    prematch_controls <- sum(treatment_indicator == 0L)
    postmatch_cases <- sum(treatment_indicator == 1L & matching_weights > 0)
    postmatch_controls <- sum(treatment_indicator == 0L & matching_weights > 0)

    # 4. Balance Summary berechnen
    balance_tab <- tryCatch(
      cobalt::bal.tab(
        a,
        disp = c("means"),
        un = TRUE,
        stats = c("m"),
        thresholds = c(m = threshold)
      ),
      error = function(e) unsatisfiable(conditionMessage(e))
    )

    # 5. Extract balance statistics. Propensity-score matching adds a synthetic
    # "distance" row; exact matching does not, so it must not be dropped blindly.
    balance <- with_adjusted_balance(a, covariate_balance(a, balance_tab$Balance))
    row_names <- rownames(balance)

    unadjusted_means_treated <- balance$M.0.Un
    unadjusted_means_control <- balance$M.1.Un
    unadjusted_mean_diff <- balance$Diff.Un

    adjusted_means_treated <- balance$M.0.Adj
    adjusted_means_control <- balance$M.1.Adj
    adjusted_mean_diff <- balance$Diff.Adj

    # Balance status und thresholds nach Matching extrahieren
    balance_info <- strsplit(balance$M.Threshold, ", ", fixed = TRUE)
    balance_covariates_post_matching <- sapply(balance_info, `[`, 1)
    balance_thresholds_post_matching <- sapply(balance_info, `[`, 2)

    # 6. Zusammenbauen des Outputs
    df <- data.frame(
      row_names,
      unadjusted_means_treated,
      unadjusted_means_control,
      unadjusted_mean_diff,
      adjusted_means_treated,
      adjusted_means_control,
      adjusted_mean_diff,
      balance_covariates_post_matching,
      balance_thresholds_post_matching,
      prematch_cases,
      prematch_controls,
      postmatch_cases,
      postmatch_controls
    )

    # 7. Rueckgabe
    jsonlite::toJSON(df, rownames = FALSE)
  })

  res$status <- outcome$status
  res$body <- outcome$body
  res
}


#* @get /numeric_columns
function(req,res) {

  # body wird ausgelesen
  body = req$body

  # numerische spalten identifizieren
  li = list()
  for (i in 1:length(body)) {

    number_single_values <- length(unique(body[[i]]))

    if (is.numeric(body[[i]]) && 20 < number_single_values) {
      li <- append(li,names(body)[i])
    }
  }

  # Umwandlung in JSON und Rueckgabe
  res$body <- toJSON(unlist(li))
  res

}

#* @get /boolean_columns
function(req,res) {

  # body wird ausgelesen
  body = req$body

  # boolsche spalten identifizieren
  li = list()
  for (i in 1:length(body)) {

    number_single_values <- length(unique(body[[i]]))

    if (20 >= number_single_values) {
      li <- append(li,names(body)[i])
    }
  }

  # Umwandlung in JSON und Rueckgabe
  res$body <- toJSON(unlist(li))
  res

}
