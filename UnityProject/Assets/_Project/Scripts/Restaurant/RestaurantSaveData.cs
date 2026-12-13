using System;
using System.Collections.Generic;
using UnityEngine;

namespace LittleOlive.Restaurant
{
    [Serializable]
    public sealed class IngredientStock
    {
        public string ingredientId;
        public int quantity;

        public IngredientStock() { }

        public IngredientStock(string id, int amount)
        {
            ingredientId = id;
            quantity = amount;
        }
    }

    [Serializable]
    public sealed class RecipePrice
    {
        public string recipeId;
        public MenuPrice price;

        public RecipePrice() { }

        public RecipePrice(string id, MenuPrice value)
        {
            recipeId = id;
            price = value;
        }
    }

    [Serializable]
    public sealed class GuestOrder
    {
        public string id;
        public string guestName;
        public string recipeId;
        public bool hasArrived;
        public long arrivalUtcTicks;
    }

    [Serializable]
    public sealed class RestaurantSaveData
    {
        public int schemaVersion = 1;
        public int day = 1;
        public int wallet;
        public int reputation;
        public int lifetimeGuestsServed;
        public int guestsServedToday;
        public int dailyRevenue;
        public bool doorsOpen;
        public bool decorated;
        public bool hasSousChef;
        public bool goalRewardClaimed;
        public List<IngredientStock> pantry = new List<IngredientStock>();
        public List<RecipePrice> menuPrices = new List<RecipePrice>();
        public List<GuestOrder> orders = new List<GuestOrder>();

        public static RestaurantSaveData NewGame(RestaurantCatalog catalog)
        {
            var data = new RestaurantSaveData { wallet = catalog.StartingWallet };

            foreach (var item in catalog.Market)
                data.pantry.Add(new IngredientStock(item.IngredientId, 0));

            foreach (var recipe in catalog.Recipes)
                data.menuPrices.Add(new RecipePrice(recipe.RecipeId, MenuPrice.Fair));

            return data;
        }

        public int GetStock(string ingredientId)
        {
            var item = pantry.Find(entry => entry.ingredientId == ingredientId);
            return item == null ? 0 : item.quantity;
        }

        public void AddStock(string ingredientId, int amount)
        {
            if (string.IsNullOrWhiteSpace(ingredientId) || amount < 0)
                throw new ArgumentOutOfRangeException(nameof(amount), "Stock must be added to a named ingredient in a non-negative quantity.");

            var item = pantry.Find(entry => entry.ingredientId == ingredientId);
            if (item == null)
                pantry.Add(new IngredientStock(ingredientId, amount));
            else
                item.quantity += amount;
        }

        public bool TrySpendStock(string ingredientId, int amount)
        {
            if (string.IsNullOrWhiteSpace(ingredientId) || amount < 0)
                return false;

            var item = pantry.Find(entry => entry.ingredientId == ingredientId);
            if (item == null || item.quantity < amount)
                return false;

            item.quantity -= amount;
            return true;
        }

        public MenuPrice GetPrice(string recipeId)
        {
            var entry = menuPrices.Find(item => item.recipeId == recipeId);
            return entry == null ? MenuPrice.Fair : entry.price;
        }

        public void SetPrice(string recipeId, MenuPrice price)
        {
            var entry = menuPrices.Find(item => item.recipeId == recipeId);
            if (entry == null)
                menuPrices.Add(new RecipePrice(recipeId, price));
            else
                entry.price = price;
        }

        public bool CanMake(RecipeDefinition recipe)
        {
            foreach (var ingredient in recipe.Ingredients)
            {
                if (GetStock(ingredient.IngredientId) < ingredient.Quantity)
                    return false;
            }

            return true;
        }

        public bool TryMake(RecipeDefinition recipe)
        {
            if (!CanMake(recipe))
                return false;

            foreach (var ingredient in recipe.Ingredients)
            {
                if (!TrySpendStock(ingredient.IngredientId, ingredient.Quantity))
                    throw new InvalidOperationException("Pantry stock changed while preparing a recipe.");
            }

            return true;
        }
    }
}
