# Task: Implement Complete SEO Optimization for IBTU E-Commerce Website

Act as a senior Technical SEO Engineer and React/Vite Full-Stack Developer.

I want you to implement professional, production-ready Search Engine Optimization (SEO) throughout my existing IBTU e-commerce website.

## 1. Project Background

Website name: IBTU – ሀበሻን ጥበብ

Website type: Ethiopian and Habesha clothing e-commerce platform.

Frontend:
- React 19
- Vite
- Tailwind CSS
- React Router
- Axios

Backend:
- Node.js
- Express.js
- MySQL/MariaDB

Production frontend domain:
https://ibtu-shop.jafarmohamed.com

Production backend API:
https://api.jafarmohamed.com/api

Target audience:
- Customers in Ethiopia
- Ethiopians living abroad
- People interested in Habesha and Ethiopian traditional clothing
- International customers interested in Ethiopian fashion

## 2. Main SEO Objectives

Optimize IBTU so that search engines can discover, understand, index, and rank its pages for relevant searches.

Target keywords include:

Primary keywords:
- Habesha clothes
- Habesha clothing
- Ethiopian traditional clothes
- Ethiopian traditional clothing
- Habesha Kemis
- Ethiopian dresses
- Ethiopian clothing online
- Online shopping Ethiopia
- Habesha fashion
- IBTU online shopping

Secondary keywords:
- Traditional Ethiopian dresses for women
- Ethiopian men's traditional clothes
- Habesha cultural clothing
- Buy Habesha Kemis online
- Ethiopian fashion online shop
- Ethiopian clothing store
- Traditional Habesha outfits
- Modern Habesha fashion

Use keywords naturally. Avoid keyword stuffing and repetitive descriptions.

## 3. Technical SEO Implementation

Inspect the existing project before modifying anything.

Implement:

### A. HTML Metadata
- SEO-friendly page titles.
- Unique meta descriptions.
- Meta robots directives where appropriate.
- Canonical URLs.
- Correct language and character encoding.
- Open Graph metadata.
- Twitter/X card metadata.
- Favicon and theme metadata.

### B. Dynamic React SEO
Implement a reusable SEO component or hook.

Every important page should have its own:
- Title
- Meta description
- Canonical URL
- Open Graph title and description
- Relevant robots directives

Use React Router to support page-specific SEO.

Do not give every page the same title or description.

### C. Homepage SEO

Optimize the homepage for:

"IBTU – Habesha Clothes and Ethiopian Traditional Clothing Online"

Create appropriate:
- SEO title
- Meta description
- H1 heading
- Descriptive page content
- Internal links to important categories
- Relevant image alt attributes

Suggested homepage description:

"Discover beautiful Habesha Kemis, Ethiopian traditional clothing, and modern Habesha fashion at IBTU. Explore unique Ethiopian clothing collections and shop online."

### D. Product Page SEO

Every product must have dynamically generated SEO metadata using its actual database information.

Include:
- Product name
- Product description
- Product image
- Product price
- Currency (ETB where applicable)
- Product availability
- Product category
- Canonical product URL

Implement appropriate Product structured data using Schema.org JSON-LD.

Never generate fake product prices, availability, ratings, or reviews.

### E. Category Page SEO

Each category should have:
- Unique SEO title
- Unique description
- Appropriate H1
- Category-specific keywords
- Canonical URL
- Descriptive category image alt text
- Internal links to products and related categories

### F. SEO-Friendly URLs

Review existing routes and improve them where necessary.

Examples:

/products
/categories/habesha-kemis
/products/beautiful-habesha-kemis

Avoid unnecessary query parameters and duplicate URLs.

Preserve backward compatibility through appropriate redirects or route handling.

## 4. Structured Data (Schema.org)

Implement valid JSON-LD structured data where appropriate:

- Organization
- WebSite
- BreadcrumbList
- Product
- ProductGroup or variants where appropriate
- Offer
- LocalBusiness only if the business has a genuine eligible physical location

Include accurate business information only.

Do not invent:
- Business addresses
- Telephone numbers
- Customer ratings
- Reviews
- Product availability

Validate structured data using Google's Rich Results Test.

## 5. Sitemap.xml

Generate a valid XML sitemap.

Include important public pages:
- Homepage
- Product listing
- Public category pages
- Individual product pages
- Other valuable indexable public pages

Exclude:
- Admin dashboard
- Login and registration
- Customer account pages
- Cart
- Checkout
- Wishlist
- Private or restricted pages

Use canonical production URLs.

Ensure product and category URLs are generated dynamically when appropriate.

## 6. Robots.txt

Create a production-ready robots.txt.

Allow search engines to crawl public shopping pages and assets.

Prevent unnecessary crawling of private areas such as:
- /admin
- /account
- /cart
- /checkout
- /wishlist

Do not accidentally block CSS, JavaScript, images, or important public pages.

Include the sitemap URL.

Remember that robots.txt is not an access-control or security mechanism.

## 7. Image SEO

Optimize all product and category images.

Implement:
- Descriptive image filenames where practical.
- Meaningful alt text.
- Lazy loading for below-the-fold images.
- Appropriate image dimensions.
- Responsive images where possible.
- Modern image formats where supported.
- Width and height attributes to reduce layout shifts.

Do not use the same generic alt text for every product.

## 8. Performance and Core Web Vitals

Improve SEO-related performance without breaking the existing UI.

Review:
- Largest Contentful Paint (LCP)
- Interaction to Next Paint (INP)
- Cumulative Layout Shift (CLS)
- JavaScript bundle size
- Lazy loading
- Code splitting
- Image optimization
- Unnecessary dependencies

Use React lazy loading and dynamic imports for suitable routes.

Do not simply increase Vite's chunk-size warning limit to hide performance problems.

## 9. Social Sharing

Configure Open Graph and Twitter/X metadata for:
- Homepage
- Product pages
- Category pages

Use relevant product images and accurate descriptions.

## 10. Important React SPA SEO Consideration

This project uses React and Vite.

Evaluate whether client-side metadata alone is sufficient for reliable search engine crawling and social sharing.

If necessary, recommend and implement an appropriate solution such as:
- Static prerendering
- SSG
- Server-side rendering

Prefer the least disruptive solution compatible with the existing project.

Do not migrate the entire application to another framework without explaining why and obtaining approval.

## 11. Google Search Console Preparation

Prepare the project for Google Search Console.

Provide:
- Sitemap URL
- Recommended verification method
- Indexing instructions
- URL inspection procedure
- Guidance for monitoring indexing and search performance

Do not claim that the website has been indexed or verified without actually completing those steps.

## 12. Security and Existing Functionality

This is an existing, working e-commerce application.

Strict requirements:

- Do not rebuild the application from scratch.
- Do not modify backend business logic unnecessarily.
- Do not break authentication or authorization.
- Do not break shopping cart, checkout, payment, or order processing.
- Do not expose environment variables or secrets.
- Do not expose private customer information.
- Do not index private customer or admin pages.
- Preserve the existing design and responsive layout.
- Do not remove existing components or features.
- Preserve existing React Router behavior.

Use the existing backend APIs and database information.

## 13. Testing and Verification

After implementation:

1. Run the production build.
2. Check for compilation errors.
3. Check all important routes.
4. Verify unique titles and descriptions.
5. Verify canonical URLs.
6. Validate sitemap.xml.
7. Validate robots.txt.
8. Validate structured data.
9. Check image alt text.
10. Check that private pages are not indexable.
11. Verify that existing e-commerce functionality still works.

Provide a complete implementation report.

## 14. Final Deliverables

At the end, provide:

1. Files created.
2. Files modified.
3. SEO features implemented.
4. New dependencies, if any.
5. Environment variable changes, if any.
6. Backend changes, if any.
7. Testing results.
8. Remaining issues.
9. Deployment instructions.
10. Google Search Console setup instructions.

## MOST IMPORTANT INSTRUCTION

First inspect the complete existing frontend and relevant backend structure.

Then create an implementation plan.

Implement the changes incrementally and safely.

Do not assume that routes, API endpoints, product fields, database columns, or existing components have a particular structure. Inspect the actual source code before using them.

If an important implementation decision requires a major architectural change, explain the reason and ask for approval before proceeding.

The final result must be production-ready and compatible with the existing IBTU e-commerce application.