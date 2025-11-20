import csv
import re

input_file = "track.txt"
output_file = "output.csv"

def convert_to_csv():
    entries = []
    current = {}
    fields = []            # ordered list of columns
    started = False        # becomes True after first dashed line

    with open(input_file, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()

            # Start reading only after the first dashed line
            if not started:
                if line.startswith("-"):   # first separator found
                    started = True
                continue
            
            # Skip empty lines and separators
            if not line or line.startswith("-"):
                # If a block ended, save the current dict
                if current:
                    entries.append(current)
                    current = {}
                continue

            # Extract key-value pairs
            if ":" in line:
                key, value = line.split(":", 1)
                key = key.strip()            #Removes leading and trailing characters
                value = value.strip()
                current[key] = value

                # Maintain field order (no duplicates)
                if key not in fields:
                    fields.append(key)

    # Write to CSV
    with open(output_file, "w", newline="", encoding="utf-8") as csv_file:            # "newline=''" prevents extra blank lines from appearing in the CSV
        writer = csv.DictWriter(csv_file, fieldnames=fields)          # What is DictWriter? A helper from Python’s csv module that lets us write rows using dictionaries
        writer.writeheader()
        writer.writerows(entries)

convert_to_csv()

'''
Step1: Start
Step2: Import re and csv modules
Step3: Store input and output filenames in variables
Step4: Open the .txt file for reading
Step5: Begin iterating line by line; start processing only after the first dashed line (--------)
Step6: If a line is empty or another dashed line:
    If current block has data, append it to entries
    Reset current dictionary
    Continue to next line
Step7: If a line contains : then:
    Split into key and value
    Strip spaces from both
    Store in current[key] = value
Step8: Maintain an ordered fields list:
    If the key is not in fields, append it
Step9: After the loop, append any remaining current block to entries
Step10: Open the CSV file
Step11: Write fields as the header and all entries as rows
Step12: End
'''


"""
DATA ANALYSIS PLAN (HIGH-LEVEL — NO CODE)

Category 1: Meals (string type)
--------------------------------
Goal: Estimate protein/fat/carbs for each breakfast, lunch, and dinner.

Two approaches:
1. Use a nutrition API to fetch macro data for common foods.
2. Create and maintain a local dataset of foods with macros.
   - If a food is missing from dataset/API:
        → ask user to manually enter macros once,
        → store for future use.

After macros are available:
- Compute total protein/fat/carbs for each meal type per day.
- Best visualizations:
        • Line plot → shows daily trend over time
        • Optional: stacked bar → visualize macro distribution in a meal

Category 2: Exercise & Productivity (integer type)
--------------------------------------------------
Goal: Track quantitative effort (reps, sets, duration, tasks completed).

- Only numeric quantity matters.
- Best visualization:
        • Line plot → shows progress over time
        • Optional: bar chart for weekly summaries

Category 3: Skincare (boolean type)
-----------------------------------
Goal: Track consistency of routine (face-wash, moisturizer, sunscreen, etc.)

- Boolean → did it or not.
- Frequency is more important than intensity.

Best visualizations:
        • Pie chart → overall percentage usage of each item
        • Bar chart → number of days each product was used
        • Heatmap → monthly skincare consistency

Purpose:
--------
This comment block serves as a planning reference for the data science workflow.
Actual implementation will come later.
"""

