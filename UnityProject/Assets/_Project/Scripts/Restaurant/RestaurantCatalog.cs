using System;
using System.Collections.Generic;
using UnityEngine;

namespace LittleOlive.Restaurant
{
    public enum MenuPrice
    {
        Cozy,
        Fair,
        Premium
    }

    [Serializable]
    public sealed class RecipeIngredient
    {
        [SerializeField] private string ingredientId;
        [SerializeField, Min(1)] private int quantity = 1;

        public string IngredientId => ingredientId;
        public int Quantity => quantity;
    }

    [CreateAssetMenu(fileName = "Recipe", menuName = "Little Olive/Restaurant/Recipe")]
    public sealed class RecipeDefinition : ScriptableObject
    {
        [SerializeField] private string recipeId;
        [SerializeField] private string displayName;
        [SerializeField, Min(1)] private int basePrice = 10;
        [SerializeField] private Sprite menuIcon;
        [SerializeField] private List<RecipeIngredient> ingredients = new List<RecipeIngredient>();

        public string RecipeId => recipeId;
        public string DisplayName => displayName;
        public int BasePrice => basePrice;
        public Sprite MenuIcon => menuIcon;
        public IReadOnlyList<RecipeIngredient> Ingredients => ingredients;
    }

    [Serializable]
    public sealed class MarketIngredient
    {
        [SerializeField] private string ingredientId;
        [SerializeField] private string displayName;
        [SerializeField, Min(1)] private int packSize = 3;
        [SerializeField, Min(1)] private int packPrice = 12;

        public string IngredientId => ingredientId;
        public string DisplayName => displayName;
        public int PackSize => packSize;
        public int PackPrice => packPrice;
    }

    [CreateAssetMenu(fileName = "RestaurantCatalog", menuName = "Little Olive/Restaurant/Catalog")]
    public sealed class RestaurantCatalog : ScriptableObject
    {
        [SerializeField, Min(0)] private int startingWallet = 240;
        [SerializeField, Min(1)] private int guestsPerDay = 5;
        [SerializeField, Min(1)] private int dailyGoal = 3;
        [SerializeField, Min(0)] private int dailyGoalReward = 25;
        [SerializeField, Min(1)] private int decorCost = 90;
        [SerializeField, Min(1)] private int sousChefCost = 140;
        [SerializeField] private List<string> guestNames = new List<string>();
        [SerializeField] private List<RecipeDefinition> recipes = new List<RecipeDefinition>();
        [SerializeField] private List<MarketIngredient> market = new List<MarketIngredient>();

        public int StartingWallet => startingWallet;
        public int GuestsPerDay => guestsPerDay;
        public int DailyGoal => dailyGoal;
        public int DailyGoalReward => dailyGoalReward;
        public int DecorCost => decorCost;
        public int SousChefCost => sousChefCost;
        public IReadOnlyList<string> GuestNames => guestNames;
        public IReadOnlyList<RecipeDefinition> Recipes => recipes;
        public IReadOnlyList<MarketIngredient> Market => market;

        public bool TryGetRecipe(string id, out RecipeDefinition recipe)
        {
            recipe = recipes.Find(item => item != null && item.RecipeId == id);
            return recipe != null;
        }

        public bool TryGetMarketIngredient(string id, out MarketIngredient ingredient)
        {
            ingredient = market.Find(item => item != null && item.IngredientId == id);
            return ingredient != null;
        }

        public List<string> Validate()
        {
            var errors = new List<string>();
            var recipeIds = new HashSet<string>(StringComparer.Ordinal);
            var ingredientIds = new HashSet<string>(StringComparer.Ordinal);

            if (recipes.Count == 0)
                errors.Add("Add at least one recipe.");
            if (market.Count == 0)
                errors.Add("Add at least one market ingredient.");
            if (guestNames.Count == 0)
                errors.Add("Add at least one guest name.");
            else if (guestNames.Exists(string.IsNullOrWhiteSpace))
                errors.Add("Guest names cannot be empty.");

            foreach (var ingredient in market)
            {
                if (ingredient == null || string.IsNullOrWhiteSpace(ingredient.IngredientId))
                {
                    errors.Add("Every market item needs an ingredient ID.");
                    continue;
                }

                if (ingredient.PackSize < 1 || ingredient.PackPrice < 1)
                    errors.Add("Market pack sizes and prices must be positive: " + ingredient.IngredientId);
                if (!ingredientIds.Add(ingredient.IngredientId))
                    errors.Add("Market ingredient IDs must be unique: " + ingredient.IngredientId);
            }

            foreach (var recipe in recipes)
            {
                if (recipe == null || string.IsNullOrWhiteSpace(recipe.RecipeId))
                {
                    errors.Add("Every recipe needs a recipe ID.");
                    continue;
                }

                if (!recipeIds.Add(recipe.RecipeId))
                    errors.Add("Recipe IDs must be unique: " + recipe.RecipeId);
                if (recipe.BasePrice < 1)
                    errors.Add(recipe.RecipeId + " needs a positive base price.");
                if (recipe.Ingredients.Count == 0)
                    errors.Add("Recipe needs at least one ingredient: " + recipe.RecipeId);

                var recipeIngredientIds = new HashSet<string>(StringComparer.Ordinal);
                foreach (var ingredient in recipe.Ingredients)
                {
                    if (ingredient == null || !ingredientIds.Contains(ingredient.IngredientId))
                        errors.Add(recipe.RecipeId + " references a missing market ingredient.");
                    else if (ingredient.Quantity < 1)
                        errors.Add(recipe.RecipeId + " has an invalid ingredient quantity.");
                    if (ingredient != null && !recipeIngredientIds.Add(ingredient.IngredientId))
                        errors.Add(recipe.RecipeId + " lists an ingredient more than once: " + ingredient.IngredientId);
                }
            }

            return errors;
        }
    }
}
