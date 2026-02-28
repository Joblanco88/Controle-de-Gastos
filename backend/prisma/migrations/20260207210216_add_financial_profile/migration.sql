-- CreateTable
CREATE TABLE "financial_profiles" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "monthly_income" DECIMAL NOT NULL DEFAULT 0.00,
    "fixed_expenses" DECIMAL NOT NULL DEFAULT 0.00,
    "has_13th_salary" BOOLEAN NOT NULL DEFAULT true,
    "vacation_month" INTEGER,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "financial_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "financial_profiles_user_id_key" ON "financial_profiles"("user_id");
