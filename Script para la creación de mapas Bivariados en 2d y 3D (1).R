# 1. PAQUETES
#------------------
install.packages("pacman")
install.packages("remotes")
install.packages("terra")

remotes::install_github("inSileco/rchelsa", force=TRUE)
remotes::install_github("chris-prener/biscale", force=TRUE)

# instalar y cargar todos los paquetes necesarios
pacman::p_load(
  geodata, tidyverse, sf, terra,
  rchelsa, biscale, elevatr, cowplot,
  gridGraphics, rayshader
)

# 2. DATOS CHELSA
#----------------

# definir el directorio de trabajo
main_dir <- getwd()

# vector de IDs de variables bioclimáticas a descargar
ids <- c(1, 12)

# función para descargar datos de CHELSA
download_chelsa_data <- function(id, path){
  rchelsa::get_chelsea_data(
    categ = "clim", type = "bio",
    id = id, path = path
  )
}

# descargar datos para cada ID
lapply(ids, download_chelsa_data, path = main_dir)

list.files()

# cargar los archivos raster
temp <- terra::rast("CHELSA_bio10_01.tif")
prec <- terra::rast("CHELSA_bio10_12.tif")

# promedio de precipitación (dividido entre 30 años)
prec_average <- prec / 30

# combinar temperatura promedio y precipitación
# en un stack de capas raster
temp_prec <- c(temp, prec_average)

# asignar nombres a cada capa del stack
names(temp_prec) <- c("temperature", "precipitation")

# 3. POLÍGONO DEL PAÍS
#---------------------

country_sf <- geodata::gadm(
  country = "COL", level = 0,
  path = main_dir
) |>
  sf::st_as_sf()

# 4. RECORTE Y REMUESTREO
#------------------------

# definir el sistema de referencia de coordenadas objetivo
target_crs <- "EPSG:9377"

# recortar el raster a la extensión del país y aplicar máscara
temp_prec_country <- terra::crop(
  temp_prec, country_sf,
  mask = TRUE
)

# obtener datos DEM desde AWS con elevatr
# convertir a SpatRaster y recortar al país
dem <- elevatr::get_elev_raster(
  locations = country_sf, z = 8,
  clip = "locations"
) |> terra::rast()

country_sf <- sf::st_transform(country_sf, terra::crs(dem))

dem <- terra::crop(dem, country_sf)
dem <- terra::mask(dem, country_sf)

# remuestrear el raster para igualar la resolución del DEM
# usando interpolación bilineal, luego reproyectar
temp_prec_resampled <- terra::resample(
  x = temp_prec_country,
  y = dem, method = "bilinear"
) |> terra::project(target_crs)

# graficar el raster remuestreado
terra::plot(temp_prec_resampled)

# convertir raster a dataframe con coordenadas
temp_prec_df <- as.data.frame(
  temp_prec_resampled, xy = TRUE
)

# 5. CLASES, PALETA Y TEMA DE MAPA
#----------------------------------

# crear clases bivariadas usando biscale
breaks <- biscale::bi_class(
  temp_prec_df, x = temperature,
  y = precipitation, style = "fisher",
  dim = 3
)

# definir la paleta de colores
pal <- "DkBlue"

# definir un tema personalizado para el mapa
theme_for_the_win <- function(){
  theme_minimal() +
    theme(
      axis.title = element_blank(),
      plot.background = element_rect(
        fill = "white", color = NA
      ),
      plot.title = element_text(
        color = "grey10", hjust = .5,
        face = "bold", vjust = -1
      ),
      plot.subtitle = element_text(
        hjust = .5, vjust = -1
      ),
      plot.caption = element_text(
        size = 9, color = "grey20",
        hjust = .5, vjust = 1
      ),
      plot.margin = unit(c(0, 0, 0, 0), "lines"
      )
    )
}

# 6. MAPA BIVARIADO 2D
#---------------------

# crear el mapa bivariado con ggplot2
map <- ggplot(breaks) +
  geom_raster(
    aes(
      x = x, y = y, fill = bi_class
    ), show.legend = FALSE
  ) +
  biscale::bi_scale_fill(
    pal = pal, dim = 3,
    flip_axes = TRUE, rotate_pal = FALSE
  ) +
  labs(
    title = "COLOMBIA: Temperatura y Precipitación",
    subtitle = "Promedio de Temperatura y Precipitación (1981-2010)",
    caption = "Fuente: CHELSA | Autor: Carlos M. Fernández B.",
    x = "", y = ""
  ) +
  coord_sf(crs = target_crs) +
  theme_for_the_win()

# crear la leyenda para el mapa bivariado
legend <- biscale::bi_legend(
  pal = pal,
  flip_axes = TRUE,
  rotate_pal = FALSE,
  dim = 3,
  xlab = "Temp (°C)",
  ylab = "Prec (mm)",
  size = 8
)

# combinar mapa y leyenda con cowplot
full_map <- cowplot::ggdraw() +
  cowplot::draw_plot(
    plot = map, x = 0, y = 0,
    width = 1, height = 1
  ) +
  cowplot::draw_plot(
    plot = legend, x = .20, y = .085,
    width = .20, height = .20
  )

# mostrar el mapa final con leyenda
print(full_map)

# guardar como archivo PNG
ggsave(
  filename = "colombia_bivariate_2d.png",
  width = 7, height = 7, dpi = 600,
  device = "png", bg = "white", full_map
)

# 7. CAPA DE TERRENO
#-------------------

# reproyectar DEM y convertirlo a dataframe
dem_df <- dem |>
  terra::project(target_crs) |>
  as.data.frame(xy = TRUE, na.rm = TRUE)

# renombrar la tercera columna como "dem"
names(dem_df)[3] <- "dem"

# crear el mapa de la capa de terreno
dem_map <- ggplot(
  dem_df, aes(x = x, y = y, fill = dem)
) +
  geom_raster() +
  scale_fill_gradientn(colors = "white") +
  guides(fill = "none") +
  labs(
    title = "COLOMBIA: Temperatura y Precipitación",
    subtitle = "Promedio de Temperatura y Precipitación (1981-2010)",
    caption = "Fuente: CHELSA | Autor: Carlos M. Fernández B.",
  ) +
  coord_sf(crs = target_crs) +
  theme_for_the_win() +
  theme(legend.position = "none")

# 8. RENDERIZAR ESCENA 3D
#------------------------

rayshader::plot_gg(
  ggobj = full_map,
  ggobj_height = dem_map,
  width = 7,
  height = 7,
  windowsize = c(600, 600),
  scale = 100,
  shadow = TRUE,
  shadow_intensity = 1,
  phi = 87, theta = 0, zoom = .56,
  multicore = TRUE
)

# alejar la cámara (zoom out)
rayshader::render_camera(zoom = .6)

# 9. ILUMINACIÓN
#---------------

url <- "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/brown_photostudio_02_4k.hdr"
hdri_file <- basename(url)

download.file(
  url = url,
  destfile = hdri_file,
  mode = "wb"
)

# 10. RENDERIZAR OBJETO 3D
#-------------------------

rayshader::render_highquality(
  filename = "colombia-bivariate-3d.png",
  preview = TRUE,
  light = FALSE,
  environment_light = hdri_file,
  intensity = 1,
  rotate_env = 90,
  parallel = TRUE,
  width = 2000, height = 2000,
  interactive = FALSE,
  backgroundhigh = "white"
)