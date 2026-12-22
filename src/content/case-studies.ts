// Case studies of client work, each on its own page at /work/<slug> and as
// cards on the home page. What I built, with which tools and why, comes
// from the CV and from the user. What the product does comes from the app
// itself (Kuver Books, studied on staging) and from the live public sites.
// Screenshots are 1360×850 (desktop) and 780×1688 (phone) WebP files in
// public/work. Screens with customers' personal details are left out.

export type Shot = {
  src: string
  alt: string
  caption: string
  /** Phone screenshots are tall (780×1688) and laid out differently. */
  phone?: boolean
}

export type CaseStudySection = {
  /** Anchor for the page's table of contents. */
  id: string
  heading: string
  /** Paragraphs. */
  body: string[]
  /** Optional bulleted list after the paragraphs. */
  points?: string[]
  /** Optional numbered steps after the paragraphs. */
  steps?: Array<{ title: string; text: string }>
  /** A diagram drawn by the page, shown after the paragraphs. */
  figure?: "figma-mcp"
  /** Screenshots for this section, shown after it. */
  shots?: Shot[]
}

export type CaseStudy = {
  slug: string
  title: string
  /** For <title> and search results: what it is, in a few words. */
  seoTitle: string
  /** One sentence: what the product is. */
  summary: string
  /** Meta description, ~150 characters. */
  description: string
  client: string
  href: string
  /** Address shown on the screenshot frames, when the app lives elsewhere. */
  appDomain?: string
  role: string
  period: string
  /** Who it's for, in a few words. */
  audience: string
  /** YYYY-MM-DD the case study was written or last changed. */
  updated: string
  stack: string[]
  /** Short highlights for the card and the page's summary. */
  highlights: string[]
  cover: Shot
  sections: CaseStudySection[]
  /** Screenshots not tied to a section, placed between sections. */
  gallery: Shot[]
  /** What I'd take to the next project. */
  lessons: string[]
}

const STAGING = "Staging data."

export const caseStudies: CaseStudy[] = [
  {
    slug: "kuver-books",
    title: "Kuver Books",
    seoTitle: "Kuver Books: building a Next.js billing SaaS",
    summary:
      "Billing, POS, inventory and accounting software for businesses in Nepal: VAT invoices in the IRD format, stock across branches and warehouses, and reports that follow the Nepali fiscal year.",
    description:
      "How I built the Next.js frontend of Kuver Books, a billing SaaS for Nepal: billing forms, a command palette, approvals, VAT reports, RBAC and Figma MCP design to code.",
    client: "AITC International",
    href: "https://kuverbooks.com/",
    appDomain: "app.kuverbooks.com",
    role: "Frontend lead, architecture to launch",
    period: "AITC International, 2022 to now",
    audience: "Shops, pharmacies, wholesalers and restaurants in Nepal",
    updated: "2026-12-22",
    stack: [
      "Next.js App Router",
      "React Server Components",
      "TypeScript",
      "Zustand",
      "React Hook Form",
      "Zod",
      "shadcn/ui",
      "Radix UI",
      "Tailwind CSS",
      "Figma MCP",
    ],
    highlights: [
      "Led the frontend from architecture to launch",
      "Eight feature modules, from inventory to the online store",
      "Keyboard-first billing with a command palette and barcode scan",
      "Draft, pending and approved documents across branches",
      "JWT in cookies, protected routes and role-based access",
      "Figma MCP for design tokens and design to code",
    ],
    cover: {
      src: "/work/kuver-books/dashboard.webp",
      alt: "The Kuver Books dashboard: a Pending Transactions banner, a purchase versus sales chart, and cards for payables, receivables and average spend.",
      caption: `The dashboard, with pending transactions, payables and receivables. ${STAGING}`,
    },
    sections: [
      {
        id: "problem",
        heading: "The problem",
        body: [
          "A shop in Nepal sells at the counter, buys from suppliers on credit, files VAT with the Inland Revenue Department (IRD), deducts TDS, and often has more than one branch or godown. Its year runs on the Bikram Sambat fiscal year, not January to December. Most of that still lives in a bill book, a spreadsheet or desktop software that only runs on one computer.",
          "Kuver Books puts it in one web app. I designed its frontend from scratch and led it through launch.",
        ],
      },
      {
        id: "modules",
        heading: "Eight modules, one app",
        body: [
          "The app is organised the way the business is. Each area of the business is a module with its own routes and its own sidebar, and they share one shell: the navigation rail, a search box, the branch, and the fiscal year.",
        ],
        points: [
          "Inventory: products and services, units, attributes, variants, categories, adjustments, material transfer and barcodes.",
          "Purchase: suppliers, purchase orders, goods received notes, purchase bills, debit notes, supplier settlement and TDS.",
          "Sales: customers, sales orders, sales invoices, credit notes, customer settlement and TDS.",
          "Finance: bank accounts, accounts payable and receivable, and cash flow.",
          "Reports: purchase, sales, VAT, inventory and TDS, each as a report and as insights.",
          "Config: company, tax and terms, branches and warehouses, invoice templates, users and roles, opening balances and data import.",
          "AI: Business Insights and Kuver Assistant, written up in their own case study.",
          "Website: a connected online store that can be switched on per business.",
        ],
      },
      {
        id: "architecture",
        heading: "Architecture: feature modules, not one big app",
        body: [
          "Billing and inventory change for different reasons and are used by different people, so the Next.js App Router app is split into feature modules: inventory, purchase, sale, finance, reports and configuration each own their routes, forms, state and data calls. A branch and its warehouses are something every module understands, not a filter added later, so a sales invoice knows which warehouse it takes stock from.",
          "Server data comes through Next.js fetch, so caching and revalidation are decided where the data is read. Zustand holds the client state that has no business on the server: the items on a bill, the selected branch, open drafts. Keeping those two apart kept the stores small and the cache honest.",
          "The fiscal year is part of that shell too. Kuver Books follows the Nepali fiscal year (FY 2083/84 at the time of writing), and changing it is a deliberate act: the app asks for confirmation and explains that the past year's data becomes read-only while reports and ledgers roll into the new one.",
        ],
      },
      {
        id: "figma-mcp",
        heading: "From Figma to code with the Figma MCP server",
        body: [
          "Kuver Books has many screens that share a shape: lists, forms and detail views, repeated across eight modules. The designs lived in Figma. Instead of reading measurements off a frame and describing them to an AI coding agent, I connected the agent to Figma through the Figma MCP server, so it read the design directly: the frame's structure, its styles and the design system's variables.",
          "I used it for two things: bringing the design tokens into the codebase, and turning frames into React components.",
        ],
        figure: "figma-mcp",
        steps: [
          {
            title: "Tokens first",
            text: "get_variable_defs reads the colour, spacing, radius and type variables a frame uses. I mapped them once into Tailwind theme tokens, so code generated later uses the theme instead of hex values and pixel sizes, and a change in Figma is a change in one place.",
          },
          {
            title: "Design to code, one frame at a time",
            text: "For a screen, get_design_context returns the frame's layout and styles as reference code, and get_screenshot returns how it should look. The agent works from both, so it sees the intent and the details.",
          },
          {
            title: "Adapt it to the codebase",
            text: "The output of the MCP server is a reference, not the final code. Each screen was rebuilt with the project's own pieces: shadcn/ui and Radix components, React Hook Form and Zod forms, and the feature module it belongs to.",
          },
          {
            title: "Check it against the design",
            text: "The finished screen is compared with the Figma screenshot, then checked by hand for what a frame can't show: keyboard order, focus states, loading and empty states.",
          },
        ],
      },
      {
        id: "billing",
        heading: "Billing forms built for the counter",
        body: [
          "Billing is data entry, done fast and all day. I built a set of reusable form components on React Hook Form and Zod, with shadcn/ui and Radix UI underneath, so the sales invoice, the purchase bill, the credit note and the rest all behave the same way.",
          "A sales invoice shows how much a form has to carry without getting in the way:",
        ],
        points: [
          "Customer, sales code, invoice and transaction dates, a due date, payment terms from “On receipt” to “Net 150”, and the warehouse the stock leaves from.",
          "An item table where products and services are found by code or name, scanned with a barcode reader (Ctrl + G), or added in bulk.",
          "Totals that update as you type and split into taxable, non-taxable and VAT, with a discount in percent or rupees and an Include TDS switch.",
          "Save as a draft, or save the invoice. Required fields are marked, and Zod catches mistakes before anything is saved.",
        ],
        shots: [
          {
            src: "/work/kuver-books/sales-invoice.webp",
            alt: "The Add sales invoice form: customer, sales code, invoice and transaction dates, due date, payment term, warehouse, an Include TDS switch, an item table with Scan Barcode (Ctrl + G), and totals.",
            caption:
              "Adding a sales invoice. Ctrl + G scans a barcode straight into the item table.",
          },
          {
            src: "/work/kuver-books/product-search.webp",
            alt: "The product search open on a sales invoice, listing products and services by code and name, each tagged Product or Service.",
            caption: `Finding an item by code or name, with products and services told apart. ${STAGING}`,
          },
        ],
      },
      {
        id: "keyboard",
        heading: "Keyboard first: a command palette and shortcuts",
        body: [
          "People who use an app all day learn it with their hands. Ctrl + K (⌘ + K on a Mac) opens a command palette from any screen: type a few letters and jump to it. The actions used most have their own shortcuts, shown right in the palette, so people learn them by using it.",
        ],
        points: [
          "Ctrl + Shift + P adds a product, U a unit, A an attribute, V a variant and K a category.",
          "Ctrl + Shift + L starts an inventory adjustment, and empty lists say so, so the shortcut is right where it's needed.",
          "Ctrl + G scans a barcode into the item table of a bill.",
        ],
        shots: [
          {
            src: "/work/kuver-books/command-palette.webp",
            alt: "The command palette open over the dashboard, listing Dashboard, Product List, Add New Product (Ctrl+Shift+P), Product Units (Ctrl+Shift+U), Product Attributes (Ctrl+Shift+A), Variant Products and Add Variants (Ctrl+Shift+V).",
            caption:
              "The command palette, with each action's shortcut beside it.",
          },
        ],
      },
      {
        id: "workflow",
        heading: "Documents that move through approval",
        body: [
          "In a business with a cashier, an accountant and an owner, a bill isn't final when it's typed. Every document in Kuver Books, from purchase orders and goods received notes to invoices and credit notes, moves through states: draft, pending, approved, then completed or partially paid. Each list has a tab per state, and the dashboard opens with a banner when something is waiting to be approved.",
          "Approved documents get a number that carries the branch and the fiscal year, like DHA1-INV00007-83-84, and an activity log records who created and approved what, and when.",
        ],
        shots: [
          {
            src: "/work/kuver-books/invoices.webp",
            alt: "The Sales Invoice list with tabs for All, Approved, In draft, Pending, Completed and Partially Paid, and invoices with Approved, Draft and Pending badges.",
            caption: `Sales invoices, filtered by state, with branch and fiscal-year numbering. ${STAGING}`,
          },
        ],
      },
      {
        id: "inventory",
        heading: "Inventory across branches and warehouses",
        body: [
          "Stock lives in more than one place, so moving it is a process, not an edit. The material transfer screen explains the three steps before you take them: a requisition asks the head office or warehouse manager for items, the goods are tracked as stock in transit while they're on the road, and a stock issue records them arriving.",
        ],
        points: [
          "Products choose a valuation method, FIFO or weighted average cost, and a VAT rate of 13% or none.",
          "Variants (size, colour) and alternate units (buy by the box, sell by the piece) are part of the product form.",
          "Barcodes are generated per product and variant, and can be downloaded and printed.",
          "A reorder level per product drives the low-stock numbers in reports and in the assistant.",
        ],
        shots: [
          {
            src: "/work/kuver-books/material-transfer.webp",
            alt: "The Material transfer screen with three cards: New requisition entry, Stock in transit and A new stock issue, each explaining the step.",
            caption:
              "Material transfer, with each step explained on the screen.",
          },
          {
            src: "/work/kuver-books/add-product.webp",
            alt: "The Add product form: product name, category, primary unit, tax rate, valuation method (FIFO), an image upload, switches for variants and sellable, and tabs for pricing, alternate units, inventory control and description.",
            caption:
              "Adding a product: valuation method, VAT, variants and units.",
          },
        ],
      },
      {
        id: "reports",
        heading: "Reports and insights for VAT, sales and stock",
        body: [
          "Each report has two views: the report itself, for the accountant and the tax office, and insights, for the owner who wants the picture first. The VAT insights show output VAT on sales, input VAT on purchases, the net tax liability, VAT from returns, a monthly trend and the top Annex 13 transactions. Sales insights show net sales, the return rate and average revenue per customer.",
          "The dashboard brings the important numbers together: payables and receivables, purchases against sales, the top items, and payments split by method: cash, bank transfer and card, and the wallets people in Nepal actually use, such as Khalti, eSewa, ConnectIPS, Fonepay, IME Pay and Prabhu Pay.",
        ],
        shots: [
          {
            src: "/work/kuver-books/vat-insights.webp",
            alt: "VAT insights: cards for sales output VAT, purchase input VAT, net tax liability and net return deductions, above a monthly VAT trend chart.",
            caption: `VAT insights: output and input VAT, net liability and the monthly trend. ${STAGING}`,
          },
          {
            src: "/work/kuver-books/sales-insights.webp",
            alt: "Sales insights: total sales, net sales, return rate and average revenue per customer, above a sales versus returns chart.",
            caption: `Sales insights. ${STAGING}`,
          },
        ],
      },
      {
        id: "printing",
        heading: "Printing, and loading only what's needed",
        body: [
          "A bill still ends up on paper. Sales invoices, sales orders and credit notes, and their purchase counterparts, each come in three printable templates: A4, A5 and a narrow one for thermal receipt printers. The business picks its default in Config.",
          "Printing needs a fair amount of code that most screens never use, so it loads with a dynamic import when someone prints, not with the billing screen. The rest of the app follows the same idea: I combined React Server Components, server-side rendering, static generation and Suspense with Next.js caching and revalidation, so data-heavy views render on the server and stream in, and only the interactive parts ship JavaScript to the browser.",
        ],
        shots: [
          {
            src: "/work/kuver-books/print-templates.webp",
            alt: "Printable configuration: A4, A5 and small thermal templates for the sales invoice and the sales order.",
            caption: "A4, A5 and thermal templates for each document.",
          },
        ],
      },
      {
        id: "auth",
        heading: "Roles, permissions and getting started",
        body: [
          "An owner, a branch manager, a cashier and an auditor should not see the same app. I implemented JWT authentication stored in cookies, protected routes and role-based access control (RBAC). Every business starts with default roles: Super Admin, which has full access and can't be changed, Admin, Cashier, User and a read-only Auditor. It can edit those or add its own.",
          "Moving from another system shouldn't mean typing everything again, so Config has an import for each kind of data: products, services, units, attributes and categories, suppliers and customers, bank accounts and opening stock, from CSV or Excel.",
        ],
        shots: [
          {
            src: "/work/kuver-books/roles.webp",
            alt: "Users and roles: Super Admin marked God mode, then Cashier, Admin, User and Auditor, each with a description, and an Add new role button.",
            caption: "Default roles, from Super Admin to a read-only Auditor.",
          },
          {
            src: "/work/kuver-books/import.webp",
            alt: "Import export configuration with cards for product, service, product unit and product attribute imports from CSV or Excel.",
            caption: "Importing data from CSV or Excel.",
          },
        ],
      },
      {
        id: "mobile",
        heading: "On a phone",
        body: [
          "Owners check the numbers on their phones, and small shops bill on them. On a narrow screen the navigation rail becomes a bottom tab bar (Dashboard, Sales, Purchase, Inventory and More), forms stack into one column, and the main actions become full-width buttons within thumb reach.",
        ],
        shots: [
          {
            src: "/work/kuver-books/mobile-dashboard.webp",
            alt: "The Kuver Books dashboard on a phone, with the pending transactions banner, a chart and a bottom tab bar.",
            caption: "The dashboard on a phone.",
            phone: true,
          },
          {
            src: "/work/kuver-books/mobile-invoice.webp",
            alt: "The Add sales invoice form on a phone, with full-width Cancel, Save as a draft and Save sales invoice buttons above stacked fields.",
            caption: "A sales invoice on a phone.",
            phone: true,
          },
        ],
      },
      {
        id: "team",
        heading: "Working with the team",
        body: [
          "Kuver Books was built by a team, and I led its frontend. At AITC I mentor about 10 junior developers and lead frontend code reviews across projects. One module structure, one form toolkit and tokens that come from Figma made reviews shorter: most questions were already answered by the pattern.",
        ],
      },
    ],
    gallery: [],
    lessons: [
      "Decide what is server state and what is client state on day one. It is the decision that keeps a large app easy to change.",
      "Bring design tokens in before any screen. Design to code with the Figma MCP is only as consistent as the tokens it maps to.",
      "For data entry, the keyboard is the interface. A command palette that shows its shortcuts teaches them for free.",
      "Model the document's life (draft, pending, approved) in the UI from the start. Approval added later touches every screen.",
    ],
  },
  {
    slug: "kuver-assistant",
    title: "Kuver Assistant",
    seoTitle: "Kuver Assistant: an AI assistant for a SaaS app",
    summary:
      "An AI assistant and a business intelligence page inside Kuver Books that answer questions from a shop's own books, show their work as they go, and ask before they change anything.",
    description:
      "How I built Kuver Assistant with the Gemini API and Vercel AI SDK: intent routing, guardrails, visible tool calls, streaming, tables and generative UI approvals.",
    client: "AITC International",
    href: "https://kuverbooks.com/features/kuver-assistant",
    appDomain: "app.kuverbooks.com",
    role: "Frontend and AI features",
    period: "AITC International, 2022 to now",
    audience: "Kuver Books customers: shop owners and their staff",
    updated: "2026-12-22",
    stack: [
      "Gemini API",
      "Vercel AI SDK",
      "Next.js",
      "React",
      "TypeScript",
      "Streaming",
      "Generative UI",
    ],
    highlights: [
      "Plain-language questions turned into reports",
      "Intent classification and guardrails",
      "Chained tool calls the user can watch",
      "Generative UI to approve or reject each action",
    ],
    cover: {
      src: "/work/kuver-assistant/answer.webp",
      alt: "Kuver Assistant open over the dashboard, answering “What is running low?” with an Out of Stock table and a Low Stock table, each with copy, download and full-screen buttons.",
      caption: `The assistant answering “What is running low?” with tables. ${STAGING}`,
    },
    sections: [
      {
        id: "problem",
        heading: "The problem",
        body: [
          "A shop owner knows the questions: what is running low, how much VAT did we collect last month, which stock is about to expire. The answers are in the reports, but finding the right report and the right filter is the hard part.",
          "I built the business intelligence interface that turns those questions into reports, and Kuver Assistant, which can also fill forms and create products. Kuver Books calls itself the first IRD-listed billing software in Nepal with a built-in AI assistant.",
        ],
      },
      {
        id: "two-ways",
        heading: "Two ways in",
        body: [
          "There are two places to ask, for two moods. Business Insights, under AI in the main navigation, is a full page for a proper question about sales, purchases, stock or VAT, answered as text or as a chart. It suggests questions to start from, such as “What are my top 10 best selling products?”, “Which stock is about to expire?” and “Compare sales against purchases by product”.",
          "Kuver Assistant is a button in the corner of every screen. It opens a panel over whatever you're doing, which can be expanded, and starts with a few suggestions: show all product units, find the supplier page, list product categories, which customers do we have.",
        ],
        shots: [
          {
            src: "/work/kuver-assistant/business-insights.webp",
            alt: "The Business Insights page: “Kuverbooks Business intelligence. Ask questions about sales, purchases, stock and VAT, get clear answers and charts”, a question box and four suggested questions.",
            caption:
              "Business Insights: one question, answered as text or a chart.",
          },
          {
            src: "/work/kuver-assistant/welcome.webp",
            alt: "The Kuver Assistant panel open over the dashboard: Welcome to Kuvera Chat, four suggested prompts, a disclaimer and “3,000 tokens left”.",
            caption: "The assistant panel, open over the dashboard.",
          },
        ],
      },
      {
        id: "routing",
        heading: "Route to known workflows, don't improvise",
        body: [
          "An assistant that writes to someone's books can't guess. So the model doesn't call the API freely. It classifies the intent of the request first, and supported sales, purchase and inventory requests go to predefined API workflows. Guardrails turn away anything outside those workflows instead of attempting it.",
          "That makes the assistant less clever on paper and much more trustworthy in a shop: the same question takes the same path every time, and every path is one we tested.",
        ],
      },
      {
        id: "tools",
        heading: "Tool calls you can watch",
        body: [
          "Some questions take more than one step. “What is running low?” lists the low-stock products, then the products, then fetches each one. I used the Vercel AI SDK with the Google Gemini API to chain those tool calls, so the model uses the result of one call to make the next, and streamed the response.",
          "The streaming isn't just the text. Each tool call appears in the panel as a step, ticked off when it finishes, so the user sees what the assistant is looking at while it works, and can tell early if it took the wrong turn.",
        ],
        shots: [
          {
            src: "/work/kuver-assistant/tool-calls.webp",
            alt: "The assistant working on “What is running low?”: steps List low stock products, List low stock products and List products, each with a tick.",
            caption:
              "Each tool call shows up as a step while the answer streams in.",
          },
        ],
      },
      {
        id: "answers",
        heading: "Answers as tables, not paragraphs",
        body: [
          "Business answers are usually lists: products, quantities, amounts. So the assistant answers with real tables, grouped with headings like Out of Stock and Low Stock, and every table has buttons to copy it, download it or open it full screen. An answer that needs to go into a message or a spreadsheet gets there in one click.",
        ],
      },
      {
        id: "approvals",
        heading: "Generative UI: the user approves every action",
        body: [
          "Before the assistant changes anything, it shows what it is about to do as real UI, not a paragraph: the product it will create, or the sales order with its lines and totals. The user approves or rejects it, and only then does the action run.",
        ],
        points: [
          "Reading is free. Writing needs a yes.",
          "The user sees the actual product or order, not a description of it, before it exists.",
          "Rejecting is one click, as easy as approving.",
        ],
      },
      {
        id: "cost",
        heading: "Honest about cost and limits",
        body: [
          "An AI model costs money per token, and a business should see what it's spending. The panel shows how many tokens are left in the chat, and each reply shows the tokens it used, split into input and output. A short line under the suggestions says that AI answers can be wrong and links to the terms. Both are small, and both keep expectations where they should be.",
        ],
      },
    ],
    gallery: [],
    lessons: [
      "In a product that touches money, an AI feature is a routing problem first and a prompt problem second.",
      "Show the tool calls. Watching the steps is how a user learns to trust, or question, the answer.",
      "Approval UI earns trust only if it shows the real result, not a summary of it.",
      "Put the cost on screen. Token counts turn an AI feature from magic into a tool people can budget for.",
    ],
  },
  {
    slug: "annapurna-art",
    title: "Annapurna Art",
    seoTitle: "Annapurna Art: a Next.js art marketplace",
    summary:
      "An online gallery and marketplace for original art, with artist profiles, curated collections and online exhibitions, selling to buyers in Nepal and abroad.",
    description:
      "How I built the React and Next.js frontend of Annapurna Art, an art marketplace with artist profiles, curated galleries, exhibitions, and Khalti and card payments.",
    client: "AITC International",
    href: "https://annapurnaart.com/",
    role: "Frontend developer",
    period: "AITC International, 2022 to now",
    audience: "Artists, and collectors in Nepal and abroad",
    updated: "2026-12-22",
    stack: ["Next.js", "React", "TypeScript", "Khalti", "Payment gateways"],
    highlights: [
      "Responsive marketplace in React and Next.js",
      "Artist profiles, curated galleries, exhibitions",
      "More than 50 artists onboarded",
      "Khalti and international payment gateways",
    ],
    cover: {
      src: "/work/annapurna-art/home.webp",
      alt: "The Annapurna Art home page: a painting called Her Manifesto hung on a gallery wall, with the category menu above it.",
      caption: "annapurnaart.com. The home page opens like a gallery wall.",
    },
    sections: [
      {
        id: "problem",
        heading: "The problem",
        body: [
          "Artists in Nepal make work that collectors abroad want, but selling it means a physical gallery, an agent, or a social media post with “DM for price”. Annapurna Art is a place to show and sell original work online, to buyers at home and overseas.",
          "I built the marketplace frontend in React and Next.js. It has onboarded more than 50 artists.",
        ],
      },
      {
        id: "product",
        heading: "What the marketplace does",
        body: [
          "Today the site lists work from artists in Nepal and from countries such as Nigeria, Ethiopia, Indonesia and the UAE.",
        ],
        points: [
          "Seven categories: painting, drawing, mixed media, printmaking, sculpture, digital and photography.",
          "Artwork pages with the medium, size, year and price, and the artist beside the work.",
          "Curated collections and exhibitions, online and physical, each with its own page.",
          "Search across artworks, artists and exhibitions, a wishlist and a cart.",
          "A Sell Artworks flow for artists who want to join.",
        ],
      },
      {
        id: "design",
        heading: "Let the art lead",
        body: [
          "On an art site the interface should get out of the way. The layouts give each work room: one large image, then the facts a collector looks for, in the order they look for them: title and artist, medium and size, then price.",
        ],
        points: [
          "Artist profiles, so a buyer can follow a person, not just a picture.",
          "Curated collections and exhibitions give the work context.",
          "Category pages with filters by style for browsing a large catalogue.",
          "A responsive layout, so a work shared to a phone looks as good as it does on a desktop.",
        ],
      },
      {
        id: "payments",
        heading: "Payments for two kinds of buyer",
        body: [
          "A buyer in Kathmandu and a buyer in London pay in different ways. I integrated Khalti, the digital wallet most people in Nepal use, alongside international payment gateways for overseas buyers, so both can check out on the site.",
        ],
      },
    ],
    gallery: [
      {
        src: "/work/annapurna-art/artwork.webp",
        alt: "An artwork page on Annapurna Art: the painting Wings between worlds by Roshan Khatri, with its medium, size and an About Artist panel.",
        caption:
          "An artwork page: the work first, then the facts a collector needs.",
      },
      {
        src: "/work/annapurna-art/category.webp",
        alt: "The painting category on Annapurna Art: a filter sidebar for category and style beside a grid of paintings with prices.",
        caption: "Browsing 347 paintings, with filters by style.",
      },
      {
        src: "/work/annapurna-art/collection.webp",
        alt: "A curated collection page on Annapurna Art called The Poetry of Abstract Art, with an introduction and a featured work.",
        caption: "A curated collection, with its own story.",
      },
      {
        src: "/work/annapurna-art/exhibition.webp",
        alt: "An exhibition page on Annapurna Art called Between Lines and Colors, with installation photos.",
        caption: "An exhibition page, with installation views.",
      },
      {
        src: "/work/annapurna-art/mobile.webp",
        alt: "The Annapurna Art home page on a phone, with the featured painting and a bottom navigation bar.",
        caption: "On a phone, with navigation at thumb reach.",
        phone: true,
      },
    ],
    lessons: [
      "In a visual product, image size and layout stability matter more than any component library.",
      "Local payment methods aren't an extra. For many buyers they're the only way to pay.",
    ],
  },
]

export function findCaseStudy(slug: string) {
  return caseStudies.find((study) => study.slug === slug)
}
