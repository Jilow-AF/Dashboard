const dataPath = "data/data.json";
console.log(dataPath);

// 1. Chargement des données
async function loadData() {
    const config = await d3.json(dataPath);
    const data = await d3.json(config.data_source);
    return data;
}

let globalColorScale;
// 2. Initialisation du Dashboard
loadData().then(data => {

    const allCategories = data.children.map(d => d.name);
    globalColorScale = d3.scaleOrdinal()
        .domain(allCategories)
        .range(d3.quantize(d3.interpolateRainbow, allCategories.length));




    initFilters(data);
    createTreeMap(data, "#chart1");
    createBarChart(data, "#chart2");
    createPieChart(data, "#chart3");
});

// 3. Filtres dynamiques
function initFilters(data) {
    // Récupération des catégories (niveau 1)
    const categories = data.children.map(d => d.name);

    const select = d3.select("#category");

    // Option "Toutes"
    select.append("option")
        .attr("value", "all")
        .text("Toutes les catégories");

    // Options dynamiques
    categories.forEach(cat => {
        select.append("option")
            .attr("value", cat)
            .text(cat);
    });

    // Événement de changement
    select.on("change", () => {
        const selectedCategory = select.property("value");
        updateCharts(data, selectedCategory);
    });
}


// 4-TreeMap

function createTreeMap(data, selector) {
    const margin = { top: 20, right: 20, bottom: 60, left: 20 };
    const width = 450 - margin.left - margin.right;
    const height = 300 - margin.top - margin.bottom;
    const categories = [...new Set(data.children.map(d => d.name))];
    console.log(categories);
    
    const color = globalColorScale;

    const treemap = d3.treemap()
        .size([width, height])
        .padding(1)
        // .round(true);

    const root = d3.hierarchy(data)
        .sum(d => d.value)
        .sort((a, b) => b.value - a.value);


    treemap(root);

    const svg = d3.select(selector)
        .append("svg")
        .attr("width", width)
        .attr("height", height);


    const nodes = svg.selectAll("g")
        .data(root.leaves())
        .enter()
        .append("g")
        .attr("transform", d => `translate(${d.x0},${d.y0})`);

    nodes.append("rect")
        .attr("class", "node")
        .attr("width", d => d.x1 - d.x0)
        .attr("height", d => d.y1 - d.y0)
        .attr("fill", d => color(d.parent.data.name))
        .append("title")
        .text(d => `${d.data.name} \n$${d.data.value}`)

    // .on("click", function (event, d) {
    //     alert(`${d.data.name}\nBudget: ${d.value.toLocaleString('fr-FR')} €`);
    // });


    const legend = d3.select(selector)
        .append("div")
        .style("margin-top", "10px")
        .style("text-align", "center");
    categories.forEach(cat => {
        const item = legend.append("span")
            .style("display", "inline-block")
            .style("margin", "5px 10px");

        item.append("span")
            .style("display", "inline-block")
            .style("width", "10px")
            .style("height", "10px")
            .style("background-color", color(cat))
            .style("margin-right", "5px")
            .style("vertical-align", "middle");

        item.append("span")
            .text(cat)
            .style("vertical-align", "middle")
            .style("font-size", "14px");
    });


}

// 5. Bar Chart - Total des financements par catégorie
function createBarChart(data, selector) {
    const margin = { top: 40, right: 20, bottom: 80, left: 80 };
    const width = 400 - margin.left - margin.right;
    const height = 300 - margin.top - margin.bottom;

    const categoryData = data.children.map(cat => ({
        name: cat.name,
        total: d3.sum(cat.children || [], d => +d.value || 0)
    }));

    console.log("Données utile:", categoryData);

    const numberCategories = categoryData.length;
    const totale = d3.sum(categoryData, d => d.total);
    const Moyenne = totale / numberCategories;


    const svg = d3.select(selector)
        .append("svg")
        .attr("width", width + margin.left + margin.right)
        .attr("height", height + margin.top + margin.bottom)
        .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const statsGroup = svg.append("g")
        .attr("class", "stats-group")
        .attr("transform", `translate(0, ${height + 75})`);

    statsGroup.append("text")
        .attr("x", width / 2)
        .attr("y", 0)
        .attr("text-anchor", "middle")
        .style("font-size", "12px")
        .style("font-weight", "bold")
        .style("fill", "#34495e")
        .text(`${numberCategories} catégories | Total: $${(totale / 1000000).toFixed(1)}M | Moyenne: $${(Moyenne / 1000000).toFixed(1)}M`);

    const x = d3.scaleBand()
        .domain(categoryData.map(d => d.name))
        .range([0, width])
        .padding(0.3);

    const y = d3.scaleLinear()
        .domain([0, d3.max(categoryData, d => d.total)])
        .nice()
        .range([height, 0]);

    const color = globalColorScale;

    // Barres
    svg.selectAll(".bar")
        .data(categoryData)
        .enter()
        .append("rect")
        .attr("class", "bar")
        .attr("x", d => x(d.name))
        .attr("y", d => y(d.total))
        .attr("width", x.bandwidth())
        .attr("height", d => height - y(d.total))
        .attr("fill", d => color(d.name))
        .attr("stroke", "#333")
        .attr("stroke-width", 1)
        .on("mouseover", function (event, d) {
            d3.select(this).attr("opacity", 0.7);
        })
        .on("mouseout", function (event, d) {
            d3.select(this).attr("opacity", 1);
        });


    // Axe X
    svg.append("g")
        .attr("class", "x-axis")
        .attr("transform", `translate(0,${height})`)
        .call(d3.axisBottom(x))
        .selectAll("text")
        .attr("transform", "rotate(-45)")
        .style("text-anchor", "end")
        .style("font-size", "10px");

    // Axe Y
    svg.append("g")
        .attr("class", "y-axis")
        .call(d3.axisLeft(y))
        .style("font-size", "11px");

    // Titre axe Y
    svg.append("text")
        .attr("transform", "rotate(-90)")
        .attr("y", -margin.left + 9)
        .attr("x", -height / 2)
        .attr("text-anchor", "middle")
        .style("font-size", "12px")
        .style("font-weight", "bold")
        .text("Montant ($)");

    // Titre du graphique
    svg.append("text")
        .attr("x", width / 2)
        .attr("y", -margin.top / 2)
        .attr("text-anchor", "middle")
        .style("font-size", "14px")
        .style("font-weight", "bold")
        .text("Total des financements par catégorie");

    // Grille
    svg.append("g")
        .attr("class", "grid")
        .attr("opacity", 0.1)
        .call(d3.axisLeft(y)
            .tickSize(-width)
            .tickFormat("")
        );
}


// 6. Pie Chart
function createPieChart(data, selector) {
    const width = 400;
    const height = 300;
    const radius = Math.min(width, height) / 2;
    const categories = [...new Set(data.children.map(d => d.name))];

    const categoryData = data.children.map(cat => ({
        name: cat.name,
        value: d3.sum(cat.children || [], d => +d.value || 0)
    }));

    const totalValue = d3.sum(categoryData, d => +d.value);

    const svg = d3.select(selector)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .append("g")
        .attr("transform", `translate(${width / 2},${height / 2})`);

    const color = globalColorScale;


    const pie = d3.pie()
        .value(d => d.value);

    const arc = d3.arc()
        .innerRadius(0)
        .outerRadius(radius);

    const arcs = svg.selectAll(".arc")
        .data(pie(categoryData))
        .enter()
        .append("g")
        .attr("class", "arc");

    arcs.append("path")
        .attr("d", arc)
        .attr("fill", d => color(d.data.name))
        .append("title")
        .text(d => {
            const percent = ((d.data.value / totalValue) * 100).toFixed(1);
            return `${d.data.name}\n${percent}%\n${d.data.value.toLocaleString('fr-FR')} $`;
        });

    const legend = d3.select(selector)
        .append("div")
        .style("margin-top", "10px")
        .style("text-align", "center");
    categories.forEach(cat => {
        const item = legend.append("span")
            .style("display", "inline-block")
            .style("margin", "5px 10px");

        item.append("span")
            .style("display", "inline-block")
            .style("width", "10px")
            .style("height", "10px")
            .style("background-color", color(cat))
            .style("margin-right", "5px")
            .style("vertical-align", "middle");

        item.append("span")
            .text(cat)
            .style("vertical-align", "middle")
            .style("font-size", "14px");
    });

}



// 7. Update Charts - Mise à jour des graphiques selon la catégorie
function updateCharts(data, selectedCategory) {

    // Filtrer les données selon la catégorie
    let filteredData;

    if (selectedCategory === "all") {
        // Si "Toutes les catégories", utiliser toutes les données
        filteredData = data;
    } else {
        // Sinon, filtrer pour ne garder que la catégorie sélectionnée
        filteredData = {
            name: data.name,
            children: data.children.filter(d => d.name === selectedCategory)
        };
    }

    // Supprimer les anciens graphiques
    d3.select("#chart1").selectAll("*").remove();
    d3.select("#chart2").selectAll("*").remove();
    d3.select("#chart3").selectAll("*").remove();

    // Recréer les graphiques avec les données filtrées
    createTreeMap(filteredData, "#chart1");
    createBarChart(filteredData, "#chart2");
    createPieChart(filteredData, "#chart3");
}
