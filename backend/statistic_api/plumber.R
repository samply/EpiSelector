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

parse_balance_threshold <- function(value = DEFAULT_BALANCE_THRESHOLD) {
  threshold <- suppressWarnings(as.numeric(value))

  if (length(threshold) != 1 || !is.finite(threshold) || threshold <= 0) {
    stop("balance_threshold must be a positive number")
  }

  threshold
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


perform_matching <- function(req, groupindicator, controllvariables, mdistance, mmethod, mreplace, mcaliper, mratio, mcalipervariables) {
  # Body auslesen
  body <- req$body
  
  print("body")
  print(body)
  
  print("Hier unser neuer Log:")
  print("Groupindicator:")
  print(groupindicator)
  print("Controllvariables")
  print(controllvariables)
  print("mdistance")
  print(mdistance)
  print("mmethod")
  print(mmethod)
  print("mreplace")
  print(mreplace)
  print("mratio")
  print(mratio)
  print("Caliper:")
  print(mcaliper)
  print("Calipervariables")
  print(mcalipervariables)
  
  
  # Typkonvertierungen
  mreplace <- if (mreplace == "") FALSE else as.logical(mreplace)
  mratio <- as.integer(mratio)
  
  # Kontrollvariablen vorbereiten
  trimed_string <- substr(controllvariables, 2, nchar(controllvariables) - 1)
  controllvariables <- trimws(strsplit(trimed_string, ",")[[1]])
  vars <- paste(controllvariables, collapse = "+")
  form <- as.formula(paste(groupindicator, "~", vars))
  
  # Caliper verarbeiten
  use_caliper <- !is.null(mcaliper) && mcaliper != ""
  if (use_caliper) {
    mcaliper_clean <- gsub("\\[|\\]", "", mcaliper)
    mcaliper_split <- trimws(strsplit(mcaliper_clean, ",")[[1]])
    mcaliper_numeric <- as.numeric(mcaliper_split)
    
    # Prüfen, ob auch mcalipervariables angegeben wurden
    has_caliper_vars <- !is.null(mcalipervariables) &&
      mcalipervariables != "" &&
      grepl("[^,[:space:]]", mcalipervariables)
    
    if (has_caliper_vars) {
      mcalipervariables_clean <- gsub("\\[|\\]", "", mcalipervariables)
      mcalipervariables_split <- trimws(strsplit(mcalipervariables_clean, ",")[[1]])
      
      # Sicherstellen, dass die Anzahl der Namen passt
      if (length(mcalipervariables_split) == length(mcaliper_numeric) &&
          all(mcalipervariables_split != "")) {
        names(mcaliper_numeric) <- mcalipervariables_split
        mcaliper <- mcaliper_numeric
        print("Using named caliper:")
        print(mcaliper)
      } else {
        stop("Mismatch between caliper values and variable names!")
      }
    } else {
      if (length(mcaliper_numeric) > 1) {
        stop("Multiple caliper values but no variable names given!")
      }
      mcaliper <- mcaliper_numeric
      print("Using global (unnamed) caliper:")
      print(mcaliper)
    }
  } else {
    mcaliper <- NULL
    print("No caliper will be used.")
  }

  # Caliper für Propensity-Score Nearest-Neighbour Matching standardisieren.
  # Toleranzen des Variablen-Matchings bleiben in den ursprünglichen Einheiten.
  standardize_caliper <- identical(mmethod, "nearest")
  
  # Matching durchführen
  if (mmethod == "exact") {
    # Tolerance 0 = exact match; variables with a tolerance > 0 are matched within +- caliper instead
    exact_vars <- setdiff(controllvariables, names(mcaliper))
    exact_form <- if (length(exact_vars) > 0) as.formula(paste("~", paste(exact_vars, collapse = "+"))) else NULL

    a <- matchit(form, data = body,
                 distance = mdistance,
                 replace = mreplace,
                 ratio = mratio,
                 caliper = mcaliper,
                 std.caliper = standardize_caliper,
                 exact = exact_form)
    
  } else if (mmethod == "nearest") {
    print("before matching")
    print(mcaliper)
    a <- matchit(form, data = body,
                 method = mmethod,
                 distance = mdistance,
                 replace = mreplace,
                 ratio = mratio,
                 caliper = mcaliper,
                 std.caliper = standardize_caliper)
    print("after matching")
    
  } else {
    a <- matchit(form, data = body,
                 method = mmethod,
                 distance = mdistance,
                 ratio = mratio)
  }
  
  return(a)
}



#* Conduct statistical matching based on a given data set
#* @post /result_data
#* @param groupindicator Name der Zielvariable
#* @param controllvariables Kontrollvariablen (JSON-Array)
#* @param mmethod Matching-Methode
#* @param mdistance Distance-Metrik
#* @param mreplace Zurücklegen
#* @param mcaliper Caliper-Wert(e)
#* @param mratio Matching-Ratio
#* @param mcalipervariables Variablen für Caliper
function(req, res,
         groupindicator,
         controllvariables,
         mdistance,
         mmethod,
         mreplace = "",
         mcaliper = "",
         mratio,
         mcalipervariables = "") {
  
  # Matching durchführen (inkl. Caliper-Handling, Konvertierungen etc.)
  a <- perform_matching(req, groupindicator, controllvariables, mdistance, mmethod, mreplace, mcaliper, mratio, mcalipervariables)
  
  # Ergebnisdatensatz generieren
  result_dataset <- match.data(a,
                               data = data.frame(req$body),
                               group = "all",
                               distance = "propensity score",
                               weights = "Matching weight",
                               subclass = "MatchingID",
                               include.s.weights = TRUE,
                               drop.unmatched = FALSE)
  
  # In JSON konvertieren und zurückgeben
  res$body <- jsonlite::toJSON(result_dataset, rownames = FALSE)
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


#* Generate summary statistics for matched data
#* @tag "statistical information"
#* @param groupindicator Grouping variable (outcome)
#* @param controllvariables Matching variables (json-array)
#* @param mdistance Distance calculation method
#* @param mmethod Matching method
#* @param mreplace With/without replacement
#* @param mcaliper Matching caliper
#* @param mratio Matching ratio
#* @param mcalipervariables Variable names for caliper (optional)
#* @param balance_threshold Maximum absolute mean difference considered balanced
#* @post /summary
function(req, res,
         groupindicator,
         controllvariables,
         mdistance,
         mmethod,
         mreplace = "",
         mcaliper = "",
         mratio,
         mcalipervariables = "",
         balance_threshold = DEFAULT_BALANCE_THRESHOLD) {
  
  body <- req$body
  threshold <- parse_balance_threshold(balance_threshold)
  
  # 1. Matching durchführen
  a <- perform_matching(
    req,
    groupindicator,
    controllvariables,
    mdistance,
    mmethod,
    mreplace,
    mcaliper,
    mratio,
    mcalipervariables
  )
  
  # 2. Matched Dataset erzeugen
  result_dataset <- match.data(a,
                               data = data.frame(body),
                               group = "all",
                               distance = "propensity score",
                               weights = "Matching weight",
                               subclass = "MatchingID",
                               include.s.weights = TRUE,
                               drop.unmatched = TRUE)
  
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
  sum <- cobalt::bal.tab(
    a,
    disp = c("means"),
    un = TRUE,
    stats = c("m"),
    thresholds = c(m = threshold)
  )
  
  # 5. Extract balance statistics. Propensity-score matching adds a synthetic
  # "distance" row; exact matching does not, so it must not be dropped blindly.
  balance <- covariate_balance(a, sum$Balance)
  row_names <- rownames(balance)
  
  unadjusted_means_treated <- balance$M.0.Un
  unadjusted_means_control <- balance$M.1.Un
  unadjusted_mean_diff <- balance$Diff.Un
  
  adjusted_means_treated <- balance$M.0.Adj
  adjusted_means_control <- balance$M.1.Adj
  adjusted_mean_diff <- balance$Diff.Adj
  
  # Balance status und thresholds nach Matching extrahieren
  balance_info <- strsplit(balance$M.Threshold, ", ", fixed = TRUE)
  balance_covariats_post_matching <- sapply(balance_info, `[`, 1)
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
    balance_covariats_post_matching,
    balance_thresholds_post_matching,
    prematch_cases,
    prematch_controls,
    postmatch_cases,
    postmatch_controls
  )
  
  # 7. Rückgabe
  res$body <- jsonlite::toJSON(df, rownames = FALSE)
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


#* @get /test
function(req,res) {
  
  # body wird ausgelesen
  body = req$body 
  
  
  # Umwandlung in JSON und Rueckgabe
  res$body <- toJSON(2)
  res
  
}
